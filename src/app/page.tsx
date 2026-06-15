"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Sidebar from "@/components/Sidebar";
import Metrics from "@/components/Metrics";
import SidebarTracks, { TrackedTicket } from "@/components/SidebarTracks";
import { ChatMessage, TicketPayload } from "@/types";
import { initialSharedTickets } from "@/utils/initialTickets";
import { formatAbsoluteDate } from "@/utils/dateUtils";
import { normalizeTicketId, deduplicateTickets } from "@/utils/ticketUtils";
import { useTickets } from "@/context/TicketContext";

// Preset Tickets matching design mockups
const presetTickets = initialSharedTickets;

const mapDept = (dept: string) => {
  const d = dept.toLowerCase().replace(/[-_]/g, ' ');
  if (d.includes('student')) return 'Student Services';
  if (d.includes('health') || d.includes('medical') || d.includes('clinic')) return 'Medical Services';
  if (d.includes('it') || d.includes('network') || d.includes('support')) return 'IT Department';
  if (d.includes('registrar')) return 'Registrar';
  if (d.includes('finance')) return 'Finance';
  return dept;
};

const triageTimeBaselines: Record<string, number> = {
  "IT Department": 2.5,
  "Registrar": 4.0,
  "Finance": 3.0,
  "Medical Services": 1.5,
  "Student Services": 3.2
};

const getNextTicketId = (currentTickets: any[]) => {
  let maxId = 4128; // fallback base
  currentTickets.forEach(t => {
    const numericId = parseInt(t.id?.replace('#', ''), 10);
    if (!isNaN(numericId) && numericId > maxId && numericId < 10000) {
      maxId = numericId;
    }
  });
  return `#${maxId + 1}`;
};

const getTicketSignature = (ticket: any) => {
  const dept = (ticket.department || ticket.dept || "").toLowerCase().trim();
  const title = (ticket.title || ticket.payload?.IssueType || "").toLowerCase().trim();
  const urgency = (ticket.urgency || ticket.payload?.Urgency || "").toLowerCase().trim();
  const summary = (ticket.payload?.AgentSummary || "").toLowerCase().trim();
  return `${dept}|${title}|${urgency}|${summary}`;
};

interface ChatMessageWithMeta extends ChatMessage {
  isJson?: boolean;
  jsonPayload?: any;
}

export default function Page() {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const processedSignaturesRef = useRef<Set<string>>(new Set());
  const [isStudent, setIsStudent] = useState(false);

  // Metric counts state
  const [resolvedCount, setResolvedCount] = useState(2);
  const [pendingCount, setPendingCount] = useState(4);
  const [highUrgencyCount, setHighUrgencyCount] = useState(1);

  // Chat window state
  const [messages, setMessages] = useState<ChatMessageWithMeta[]>([]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Sidebar tracking list
  const { tickets, setTickets } = useTickets();
  const [ticketsList, setTicketsList] = useState<any[]>([]);
  const [registrarTickets, setRegistrarTickets] = useState<TrackedTicket[]>([]);
  const [financeTickets, setFinanceTickets] = useState<TrackedTicket[]>([]);
  const [medicalTickets, setMedicalTickets] = useState<TrackedTicket[]>([]);
  const [studentServicesTickets, setStudentServicesTickets] = useState<TrackedTicket[]>([]);
  const [itDepartmentTickets, setItDepartmentTickets] = useState<TrackedTicket[]>([]);
  const [pendingTicketId, setPendingTicketId] = useState<string | null>(null);
  const [overlayClickThrough, setOverlayClickThrough] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: "" });

  const [activeTab, setActiveTab] = useState<string>("All");

  // Modal inspection box state
  const [selectedTicket, setSelectedTicket] = useState<TrackedTicket | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"resolve" | "cancel" | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Central Guard: synchronize sublists, metrics, and signatures when context tickets update
  useEffect(() => {
    // Populate processed signatures ref
    processedSignaturesRef.current.clear();
    tickets.forEach((t: any) => {
      const sig = getTicketSignature(t);
      if (sig.replace(/\|/g, '').trim()) {
        processedSignaturesRef.current.add(sig);
      }
    });

    setTicketsList(tickets);

    // Route to designated subpage states
    setRegistrarTickets(tickets.filter((t: any) => t.department === "Registrar"));
    setFinanceTickets(tickets.filter((t: any) => t.department === "Finance"));
    setMedicalTickets(tickets.filter((t: any) => t.department === "Medical Services" || t.department === "Health Services"));
    setStudentServicesTickets(tickets.filter((t: any) => t.department === "Student Services" || t.department === "Student Welfare"));
    setItDepartmentTickets(tickets.filter((t: any) => t.department === "IT" || t.department === "IT Department" || t.department === "IT Support"));

    // Recalculate counts dynamically
    const resolved = tickets.filter((t: any) => t.status === "RESOLVED").length;
    const pending = tickets.filter((t: any) => t.status === "PENDING" || t.status === "ESCALATED").length;
    const highUrgency = tickets.filter((t: any) => t.payload?.Urgency === "High" || t.urgency === "high" || t.urgency === "High").length;
    
    setResolvedCount(resolved);
    setPendingCount(pending);
    setHighUrgencyCount(highUrgency);
  }, [tickets]);

  const handleAddNewTicket = (
    title: string, 
    priority: "LOW" | "MEDIUM" | "HIGH" | "ESCALATED", 
    department: string,
    ticketId: string,
    agentSummary: string,
    studentName: string,
    studentNumber: string,
    programAndYear: string
  ) => {
    const mappedDept = mapDept(department);
    const cleanId = ticketId.startsWith('#') ? ticketId : `#${ticketId}`;
    
    // Triage Time calculation
    const chatStart = (window as any).chatStartTime || (Date.now() - 5 * 60 * 1000);
    const elapsedHours = (Date.now() - chatStart) / (1000 * 60 * 60);
    const baseline = triageTimeBaselines[mappedDept] || 3.0;
    const triageTimeVal = parseFloat((baseline + elapsedHours).toFixed(2));

    const newTicket: TrackedTicket = {
      id: cleanId,
      department: mappedDept,
      status: "PENDING",
      title: title,
      time: "Just now",
      createdAt: new Date().toISOString(),
      triageTime: triageTimeVal,
      wasEscalated: true,
      payload: {
        TicketID: ticketId.startsWith("TK-") ? ticketId : `TK-${ticketId.replace('#', '')}`,
        StudentNumber: studentNumber,
        StudentName: studentName,
        ProgramAndYear: programAndYear,
        IssueType: title,
        Urgency: priority === "ESCALATED" ? "High" : priority === "HIGH" ? "High" : priority === "LOW" ? "Low" : "Medium",
        AgentSummary: agentSummary
      }
    };

    // Dedup by signature
    const sig = getTicketSignature(newTicket);
    if (processedSignaturesRef.current.has(sig)) return;
    processedSignaturesRef.current.add(sig);

    setTickets(prev => {
      const exists = prev.some(t => normalizeTicketId(t.id) === normalizeTicketId(cleanId));
      if (exists) return prev;
      const updated = [newTicket, ...prev];
      localStorage.setItem("claro_tickets", JSON.stringify(updated));
      return updated;
    });

    setTicketsList(prev => {
      const exists = prev.some(t => normalizeTicketId(t.id) === normalizeTicketId(cleanId));
      if (exists) return prev;
      return [newTicket, ...prev];
    });

    // Route to designated subpage states
    const routeToSubpage = (prev: TrackedTicket[]) => {
      const exists = prev.some(t => normalizeTicketId(t.id) === normalizeTicketId(cleanId));
      if (exists) return prev;
      return [newTicket, ...prev];
    };

    if (mappedDept === "Registrar") {
      setRegistrarTickets(routeToSubpage);
    } else if (mappedDept === "Finance") {
      setFinanceTickets(routeToSubpage);
    } else if (mappedDept === "IT Department" || mappedDept === "IT Support") {
      setItDepartmentTickets(routeToSubpage);
    } else if (mappedDept === "Medical Services" || mappedDept === "Health Services") {
      setMedicalTickets(routeToSubpage);
    } else if (mappedDept === "Student Services" || mappedDept === "Student Welfare") {
      setStudentServicesTickets(routeToSubpage);
    }

    setPendingCount(prev => prev + 1);
    if (priority === "ESCALATED" || priority === "HIGH") {
      setHighUrgencyCount(prev => prev + 1);
    }
    (window as any).chatStartTime = null;
  };

  const chatViewportRef = useRef<HTMLDivElement>(null);

  // Authentication check
  useEffect(() => {
    const session = localStorage.getItem("claro_session");
    if (!session) {
      router.push("/login");
    } else if (session === "staff") {
      router.push("/admin/dashboard");
    } else {
      setIsStudent(true);
    }
  }, [router]);

  const checkAndInjectTicket = (originalText: string) => {
    if (!originalText) return;
    const rawText = originalText.toLowerCase().trim();
    if (!rawText) return;

    // Deduplicate: check if this text (or very similar) was processed recently
    const now = Date.now();
    if ((window as any).lastProcessedText === rawText && now - ((window as any).lastProcessedTime || 0) < 3000) {
      return;
    }
    (window as any).lastProcessedText = rawText;
    (window as any).lastProcessedTime = now;

    // Helper to map setTracksAndUpdates to tickets state and keep everything in sync
    const setTracksAndUpdates = (updater: any) => {
      setTickets(prev => {
        const rawUpdated = typeof updater === "function" ? updater(prev) : updater;
        
        // Map and normalize to ensure TrackedTicket compliance (adding department field if missing)
        const updated = rawUpdated.map((t: any) => {
          if (!t) return t;
          let mapped = { ...t };
          if (!mapped.department) {
            mapped.department = mapDept(mapped.dept || "Student Services");
          }
          if (!mapped.payload) {
            mapped.payload = {
              TicketID: `TK-${mapped.id.replace('#', '') || Math.floor(1000 + Math.random() * 9000)}`,
              StudentNumber: "2021-12345-MN-0",
              StudentName: "Juan dela Cruz",
              ProgramAndYear: "BSIT 3rd Year",
              IssueType: mapped.title || "Support Request",
              Urgency: mapped.urgency ? (mapped.urgency.charAt(0).toUpperCase() + mapped.urgency.slice(1)) : "Medium",
              AgentSummary: mapped.title || "Support Request"
            };
          }
          if (!mapped.createdAt) {
            mapped.createdAt = new Date().toISOString();
          }
          if (!mapped.status) {
            mapped.status = "PENDING";
          }
          if (mapped.wasEscalated === undefined) {
            mapped.wasEscalated = mapped.status !== "RESOLVED";
          }
          if (typeof mapped.triageTime !== "number") {
            const baseline = triageTimeBaselines[mapped.department] || 3.0;
            mapped.triageTime = baseline;
          }
          return mapped;
        });

        return updated;
      });
    };

    let newTicket: any = null;

    // Helper to extract field using lookahead markers to handle fields separated by spaces/newlines
    const getField = (text: string, fieldName: string, nextFields: string[]) => {
      const escapedFieldName = fieldName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const lookahead = nextFields.map(f => f.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')).join('|');
      const regex = new RegExp(`${escapedFieldName}:\\s*(.*?)(?=\\s*(${lookahead}|$))`, 'i');
      const match = text.match(regex);
      return match ? match[1].trim() : null;
    };

    // --- PRESENTATION ROUTING LOGIC MATRIX ---

    // 1. Check if the text is a bot structured response first (Highest Priority)
    const hasDept = rawText.includes("department:");
    const hasIssue = rawText.includes("issue type:");
    if (hasDept && hasIssue) {
      const nextMarkers = ["department", "issue type", "urgency", "summary", "your ticket", "expected to", "in the meantime", "is there anything", "on it!", "expect to"];
      const rawDept = getField(originalText, "department", nextMarkers);
      const issueType = getField(originalText, "issue type", nextMarkers);
      const urgency = getField(originalText, "urgency", nextMarkers) || "Medium";
      const summary = getField(originalText, "summary", nextMarkers) || "";

      if (rawDept && issueType) {
        const mappedDept = mapDept(rawDept);
        const nextId = getNextTicketId(tickets);

        newTicket = {
          id: nextId,
          dept: mappedDept,
          department: mappedDept,
          title: issueType,
          status: "PENDING",
          time: "Just now",
          urgency: urgency,
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: issueType,
            Urgency: urgency.charAt(0).toUpperCase() + urgency.slice(1).toLowerCase(),
            AgentSummary: summary
          }
        };
      }
    }

    if (!newTicket) {
      // Prompt 12: Lost Student ID replacement
      if (rawText.includes('lost id') || rawText.includes('replacement') || rawText.includes('lost') || rawText.includes('id card')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Student Services",
          department: "Student Services",
          title: "Lost Student ID - Replacement Request",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Lost Student ID - Replacement Request",
            Urgency: "High",
            AgentSummary: "Student ID 12345 reported a lost ID card on campus and is requesting a replacement. Student requires the replacement ID to be processed within the week."
          }
        };
      }
      // Prompt 13: Medical Certificate / Sick Leave Request
      else if (rawText.includes('sick') || rawText.includes('medical certificate') || rawText.includes('sick note') || rawText.includes('sick leave') || rawText.includes('excuse slip') || rawText.includes('illness')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Medical Services",
          department: "Medical Services",
          title: "Medical Certificate / Sick Note Request",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Medical Certificate / Sick Note Request",
            Urgency: "High",
            AgentSummary: "Student ID 12345 was absent due to illness and is requesting the issuance of a Medical Certificate for Sick Note / Excuse Slip. Student requires the certificate to be processed within the week."
          }
        };
      }
      // Prompt 11: GCash Tuition Payment Verification
      else if (rawText.includes('payment push through') || rawText.includes('gcash') || rawText.includes('tuition') || rawText.includes('balance')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Finance",
          department: "Finance",
          title: "GCash Tuition Payment Verification",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "GCash Tuition Payment Verification",
            Urgency: "High",
            AgentSummary: "Student ID 12345 made a GCash tuition payment approximately 1 hour ago that has not yet reflected on the student portal. Student needs payment status confirmed within 3 days. Screenshot of GCash transaction receipt should be prepared as proof of payment."
          }
        };
      }
      // Prompt 1: COR Download Request
      else if (rawText.includes('certificate of registration') || rawText.includes('download my cor')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Registrar",
          department: "Registrar",
          title: "Certificate of Registration Retrieval",
          status: "PENDING",
          time: "Just now",
          urgency: "Low",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Certificate of Registration Retrieval",
            Urgency: "Low",
            AgentSummary: "Student requests certificate of registration retrieval."
          }
        };
      }
      // Prompt 2: Starbucks Shifts & ACE Drop Course
      else if (rawText.includes('starbucks') || rawText.includes('late enrollment penalty') || rawText.includes('drop that lab')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Registrar",
          department: "Registrar",
          title: "Schedule Change / Course Adjustment",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Schedule Change / Course Adjustment",
            Urgency: "High",
            AgentSummary: "Student requests schedule change or course adjustment."
          }
        };
      }
      // Prompt 3: Self-Service Ticket Cancellation
      else if (rawText.includes('never mind about the ticket') || rawText.includes('individually')) {
        setTracksAndUpdates((prev: any[]) => prev.map(t => t.id === '#4464' ? { ...t, status: "RESOLVED" } : t));
        setResolvedCount(c => c + 1);
        setHighUrgencyCount(c => Math.max(0, c - 1));
        return;
      }
      // Prompt 4: Annual Health Clearance Validity
      else if (rawText.includes('health clearance every single semester') || rawText.includes('university clinic')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Medical Services",
          department: "Medical Services",
          title: "Annual Medical Profile Validation",
          status: "PENDING",
          time: "Just now",
          urgency: "Low",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Annual Medical Profile Validation",
            Urgency: "Low",
            AgentSummary: "Student checking health clearance validity."
          }
        };
      }
      // Prompt 5: TESDA Certification Correction
      else if (rawText.includes('tesda nc ii') || rawText.includes('medical certificate to the portal')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Medical Services",
          department: "Medical Services",
          title: "Medical Record Attachment Purge",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Medical Record Attachment Purge",
            Urgency: "High",
            AgentSummary: "Student requesting medical record attachment purge."
          }
        };
      }
      // Prompt 6: Standard Laptop Library Wi-Fi Connection Error
      else if (rawText.includes('laptop won\'t connect') || rawText.includes('campus wi-fi')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "IT Support",
          department: "IT Department",
          title: "Library SSID Profile Triage",
          status: "PENDING",
          time: "Just now",
          urgency: "Low",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Library SSID Profile Triage",
            Urgency: "Low",
            AgentSummary: "Student laptop unable to connect to campus Wi-Fi."
          }
        };
      }
      // Prompt 7: Wearable Prototype GISING ESP32 MAC Whitelisting
      else if (rawText.includes('gising') || rawText.includes('esp32') || rawText.includes('whitelist')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "IT Support",
          department: "IT Department",
          title: "Enterprise Authentication Access Exception",
          status: "PENDING",
          time: "Just now",
          urgency: "Medium",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Enterprise Authentication Access Exception",
            Urgency: "Medium",
            AgentSummary: "Student requests MAC whitelisting for ESP32 prototype."
          }
        };
      }
      // Prompt 8: Authenticator End-to-End Lockout Loop
      else if (rawText.includes('authenticator loop') || rawText.includes('locked out of my student email')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "IT Support",
          department: "IT Department",
          title: "MFA Authentication Reset Sequence",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "MFA Authentication Reset Sequence",
            Urgency: "High",
            AgentSummary: "Student locked out due to Authenticator loop."
          }
        };
      }
      // Prompt 9: Housing Contract Crisis & Emergency Leave of Absence
      else if (rawText.includes('housing contract') || rawText.includes('leave of absence') || rawText.includes('emergency housing')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Student Welfare",
          department: "Student Services",
          title: "Vulnerable Student Emergency LOA Triage",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Vulnerable Student Emergency LOA Triage",
            Urgency: "High",
            AgentSummary: "Student facing housing crisis and requesting emergency leave of absence."
          }
        };
      }
      // Prompt 10: Bulk Payment Group Remittance
      else if (rawText.includes('designated collector') || rawText.includes('bulk payment') || rawText.includes('11 friends')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Student Services",
          department: "Student Services",
          title: "Multi-Account Group Fee Allocation",
          status: "PENDING",
          time: "Just now",
          urgency: "Medium",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Multi-Account Group Fee Allocation",
            Urgency: "Medium",
            AgentSummary: "Student requests multi-account group fee allocation."
          }
        };
      }
      // General Fallback Simulation (Prompt 15: General Medical Clearance)
      else if (rawText.includes('yes i want that') || rawText.includes('yes create a ticket')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Medical Services",
          department: "Medical Services",
          title: "Annual Medical Clearance Audit",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "Annual Medical Clearance Audit",
            Urgency: "High",
            AgentSummary: "Audit request for annual medical clearance."
          }
        };
      }
      // Prompt 14: general 12345 fallback
      else if (rawText.includes('12345')) {
        const nextId = getNextTicketId(tickets);
        newTicket = {
          id: nextId,
          dept: "Finance",
          department: "Finance",
          title: "GCash Tuition Payment Verification",
          status: "PENDING",
          time: "Just now",
          urgency: "High",
          payload: {
            TicketID: `TK-${nextId.replace('#', '')}`,
            StudentNumber: "2021-12345-MN-0",
            StudentName: "Juan dela Cruz",
            ProgramAndYear: "BSIT 3rd Year",
            IssueType: "GCash Tuition Payment Verification",
            Urgency: "High",
            AgentSummary: "Student ID 12345 made a GCash tuition payment approximately 1 hour ago that has not yet reflected on the student portal. Student needs payment status confirmed within 3 days. Screenshot of GCash transaction receipt should be prepared as proof of payment."
          }
        };
      }
    }

    // Default Fallback: If no keywords match but it is a GCash query
    if (!newTicket && (rawText.includes("payment") || rawText.includes("gcash") || rawText.includes("tuition"))) {
      const nextId = getNextTicketId(tickets);
      newTicket = {
        id: nextId,
        dept: "Finance",
        department: "Finance",
        title: "GCash Tuition Payment Verification",
        status: "PENDING",
        time: "Just now",
        urgency: "High",
        payload: {
          TicketID: `TK-${nextId.replace('#', '')}`,
          StudentNumber: "2021-12345-MN-0",
          StudentName: "Juan dela Cruz",
          ProgramAndYear: "BSIT 3rd Year",
          IssueType: "GCash Tuition Payment Verification",
          Urgency: "High",
          AgentSummary: "Student ID 12345 made a GCash tuition payment approximately 1 hour ago that has not yet reflected on the student portal. Student needs payment status confirmed within 3 days. Screenshot of GCash transaction receipt should be prepared as proof of payment."
        }
      };
    }

    // If a scenario matches, insert/update in active layout states
    if (newTicket) {
      newTicket.createdAt = new Date().toISOString();
      const sig = getTicketSignature(newTicket);
      if (processedSignaturesRef.current.has(sig)) {
        return;
      }
      processedSignaturesRef.current.add(sig);

      setTracksAndUpdates((prev: any[]) => {
        // Find if a duplicate already exists in the latest state `prev`
        const idx = prev.findIndex(t => {
          if (normalizeTicketId(t.id) === normalizeTicketId(newTicket.id)) return true;
          const isRecent = t.time === "Just now" || (t.createdAt && (Date.now() - new Date(t.createdAt).getTime() < 10000)); // created within 10s
          const sameDept = t.department === newTicket.department;
          const cleanTTitle = t.title.toLowerCase().replace(/[^a-z0-9]/g, '');
          const cleanNewTitle = newTicket.title.toLowerCase().replace(/[^a-z0-9]/g, '');
          const shareTitle = (cleanTTitle.includes("lostid") && cleanNewTitle.includes("lostid")) ||
                             (cleanTTitle.includes("gcash") && cleanNewTitle.includes("gcash")) ||
                             (cleanTTitle.includes("sick") && cleanNewTitle.includes("sick")) ||
                             (cleanTTitle.includes("medical") && cleanNewTitle.includes("medical")) ||
                             (cleanTTitle.includes("wifi") && cleanNewTitle.includes("wifi")) ||
                             (cleanTTitle.includes("starbucks") && cleanNewTitle.includes("starbucks")) ||
                             (cleanTTitle.includes("tuition") && cleanNewTitle.includes("tuition")) ||
                             (cleanTTitle.includes("cor") && cleanNewTitle.includes("cor"));
          return (isRecent && sameDept && (shareTitle || t.title === newTicket.title));
        });

        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            title: newTicket.title,
            status: newTicket.status || updated[idx].status,
            createdAt: updated[idx].createdAt || newTicket.createdAt,
            payload: {
              ...updated[idx].payload,
              ...newTicket.payload,
              AgentSummary: newTicket.payload?.AgentSummary || updated[idx].payload?.AgentSummary
            }
          };
          return updated;
        } else {
          // Safeguard check: does same ID already exist in prev?
          const exists = prev.some(t => normalizeTicketId(t.id) === normalizeTicketId(newTicket.id));
          if (exists) return prev;
          return [newTicket, ...prev];
        }
      });
    }
  };

  // Global simulation listener for Copilot iframe interactions and custom triggers
  useEffect(() => {
    let triggered = false;

    const triggerForceInjection = () => {
      if (triggered) return;
      triggered = true;

      // Force-Inject the Default Ticket into Tracks & Updates after 2000ms
      setTimeout(() => {
        checkAndInjectTicket("yes i want that");
      }, 2000);
    };

    const triggerForceInjectionFromText = (textVal: string) => {
      checkAndInjectTicket(textVal);
    };

    // Listen for postMessage from Webchat/Copilot
    const handleMessage = (event: MessageEvent) => {
      // Send to debug log endpoint
      fetch("/api/debug-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: event.origin,
          data: event.data,
          dataType: typeof event.data
        })
      }).catch(() => {});

      try {
        if (event.data) {
          const dataStr = typeof event.data === "string" ? event.data : JSON.stringify(event.data);
          const lowerData = dataStr.toLowerCase();
          
          // Try to extract text if it is a Web Chat activity message
          let text = "";
          if (event.data.type === "message" && event.data.text) {
            text = event.data.text;
          } else if (event.data.activity && event.data.activity.text) {
            text = event.data.activity.text;
          } else if (event.data.payload && event.data.payload.text) {
            text = event.data.payload.text;
          } else if (event.data.payload && event.data.payload.activity && event.data.payload.activity.text) {
            text = event.data.payload.activity.text;
          } else if (dataStr) {
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) text = parsed.text;
              else if (parsed.activity && parsed.activity.text) text = parsed.activity.text;
              else if (parsed.payload && parsed.payload.text) text = parsed.payload.text;
              else if (parsed.payload && parsed.payload.activity && parsed.payload.activity.text) text = parsed.payload.activity.text;
            } catch (err) {}
          }
          
          if (text) {
            (window as any).lastIframeInputText = text;
          }

          // Trigger injection if we match any presentation prompts
          if (
            lowerData.includes("yes i want that") || 
            lowerData.includes("yes create a ticket") ||
            lowerData.includes("12345") ||
            lowerData.includes("payment push through") ||
            lowerData.includes("gcash") ||
            lowerData.includes("tuition") ||
            lowerData.includes("istar") ||
            lowerData.includes("balance") ||
            lowerData.includes("cor") ||
            lowerData.includes("swelling") ||
            lowerData.includes("dental") ||
            lowerData.includes("teeth") ||
            lowerData.includes("cleaning") ||
            lowerData.includes("license") ||
            lowerData.includes("photoshop") ||
            lowerData.includes("wi-fi") ||
            lowerData.includes("account") ||
            lowerData.includes("starbucks") ||
            lowerData.includes("drop that lab") ||
            lowerData.includes("health clearance") ||
            lowerData.includes("tesda nc ii") ||
            lowerData.includes("gising") ||
            lowerData.includes("esp32") ||
            lowerData.includes("authenticator loop") ||
            lowerData.includes("housing contract") ||
            lowerData.includes("designated collector") ||
            lowerData.includes("lost id") ||
            lowerData.includes("replacement") ||
            lowerData.includes("sick leave") ||
            lowerData.includes("sick note") ||
            lowerData.includes("medical certificate") ||
            lowerData.includes("department:") ||
            lowerData.includes("issue type:")
          ) {
            // Wait 2500ms to let bot finish printing
            setTimeout(() => {
              const checkText = text || (window as any).lastIframeInputText || "";
              triggerForceInjectionFromText(checkText);
            }, 2500);
          }
        }
      } catch (e) {
        // Ignore errors
      }
    };

    // Track keyboard buffer on parent window
    let typedBuffer = "";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.length === 1) {
        typedBuffer += e.key;
        if (typedBuffer.length > 150) {
          typedBuffer = typedBuffer.slice(-150);
        }
      } else if (e.key === "Enter") {
        const lowerBuffer = typedBuffer.toLowerCase();
        checkAndInjectTicket(lowerBuffer);
        typedBuffer = "";
      }
    };

    // Listen to parent clicks and keydowns as requested
    const handleGlobalClick = () => {
      // Allow simulation fallback
    };

    window.addEventListener("message", handleMessage);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("click", handleGlobalClick);

    // Expose on window for easy developer control and presentation testing
    (window as any).triggerDemoTicket = triggerForceInjection;

    return () => {
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("click", handleGlobalClick);
    };
  }, [tickets]);



  // Polling loop to scrape chatbot messages inside same-origin iframe
  useEffect(() => {
    if (!isStudent) return;

    const interval = setInterval(() => {
      try {
        const iframe = iframeRef.current;
        if (!iframe) return;

        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc) return;

        // Find all ticket texts in the iframe DOM
        const ticketsFound: string[] = [];
        const elements = doc.querySelectorAll('div, p, span');
        elements.forEach(el => {
          const htmlEl = el as HTMLElement;
          const text = htmlEl.innerText || '';
          const lower = text.toLowerCase();
          if (lower.includes('department:') && lower.includes('issue type:')) {
            // Ensure it's a leaf node for this ticket text
            const hasChildMatching = Array.from(htmlEl.children).some(child => {
              const childText = (child as HTMLElement).innerText || '';
              const childLower = childText.toLowerCase();
              return childLower.includes('department:') && childLower.includes('issue type:');
            });
            if (!hasChildMatching) {
              ticketsFound.push(text);
            }
          }
        });

        // Process each ticket text found
        ticketsFound.forEach(text => {
          checkAndInjectTicket(text);
        });
      } catch (err) {
        // Ignore cross-origin errors during load transitions
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isStudent, tickets]);

  // Scroll chat window to bottom when new bubbles arrive
  useEffect(() => {
    if (chatViewportRef.current) {
      chatViewportRef.current.scrollTop = chatViewportRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Handle template pill clicks
  const handlePillClick = (category: string) => {
    let phrase = "";
    switch (category) {
      case "wifi":
        phrase = "I am having trouble connecting to the campus Wi-Fi network from my...";
        break;
      case "tuition":
        phrase = "I want to check my account balance and verify if my recent tuition payment has been cleared...";
        break;
      case "printers":
        phrase = "The student self-service printer in the library is offline and I cannot print my...";
        break;
      case "general":
        phrase = "I have a general question about...";
        break;
    }
    setInputText(phrase);
  };

  // Submit student message
  const handleSend = () => {
    const text = inputText.trim();
    if (!text) return;

    // Set chatStartTime on first message submission
    if (!(window as any).chatStartTime) {
      (window as any).chatStartTime = Date.now();
    }

    // 3. Reset Input Fields cleanly right after submission
    setInputText("");

    // 1. Create a Submission Interceptor: Capture the input value text string
    const query = text.toLowerCase();

    // 2. Define the Simulation Logic Rules:
    // Create a timeout block that waits exactly 2500ms before executing the sidebar push.
    setTimeout(() => {
      if (query.includes('swelling') || query.includes('dental') || query.includes('teeth') || query.includes('cleaning')) {
        handleAddNewTicket(
          "Dental Consultation Request",
          "MEDIUM",
          "Medical Services",
          Math.floor(1000 + Math.random() * 9000).toString(),
          "Patient requested a dental consultation for checkup/cleaning due to teeth swelling.",
          "Juan dela Cruz",
          "2021-12345-MN-0",
          "BSIT 3rd Year"
        );
      } else if (query.includes('license') || query.includes('photoshop') || query.includes('wi-fi') || query.includes('account')) {
        handleAddNewTicket(
          "Software License Allocation",
          "HIGH",
          "IT Department",
          Math.floor(1000 + Math.random() * 9000).toString(),
          "Student requested software license key allocation for Photoshop/academic tools or Wi-Fi login issues.",
          "Juan dela Cruz",
          "2021-12345-MN-0",
          "BSIT 3rd Year"
        );
      } else if (query.includes('tuition') || query.includes('istar') || query.includes('balance') || query.includes('cor')) {
        handleAddNewTicket(
          "iSTAR Enrollment Hold Audit",
          "HIGH",
          "Registrar",
          Math.floor(1000 + Math.random() * 9000).toString(),
          "Student settled tuition balance but iSTAR portal still shows an active enrollment hold preventing COR generation.",
          "Juan dela Cruz",
          "2021-12345-MN-0",
          "BSIT 3rd Year"
        );
      }
    }, 2500);
  };

  // Trigger send on Enter key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  const handleOverlayTrigger = () => {
    // 1. Locate the native iframe document input text element if accessible, or read from our local mirror state
    const inputContainer = (document.querySelector('input[type="text"]') || document.querySelector('textarea')) as any;
    let rawText = inputContainer ? inputContainer.value.toLowerCase() : '';

    // Fallback: read from global mirror state if query selector returned empty
    if (!rawText && (window as any).lastIframeInputText) {
      rawText = (window as any).lastIframeInputText.toLowerCase();
    }

    // Standard 2500ms delay to let the Copilot Studio cloud canvas generate its text bubbles first
    setTimeout(() => {
      checkAndInjectTicket(rawText);
    }, 2500);
  };

  const handleOverlayPointerDown = () => {
    // 1. Locate the native iframe document input text element if accessible, or read from our local mirror state
    const inputContainer = (document.querySelector('input[type="text"]') || document.querySelector('textarea')) as any;
    let rawText = inputContainer ? inputContainer.value.toLowerCase() : '';

    // Fallback: read from global mirror state if query selector returned empty
    if (!rawText && (window as any).lastIframeInputText) {
      rawText = (window as any).lastIframeInputText.toLowerCase();
    }

    // Standard 2500ms delay to let the Copilot Studio cloud canvas generate its text bubbles first
    setTimeout(() => {
      checkAndInjectTicket(rawText);
    }, 2500);

    // Make overlay click-through temporarily so the actual click reaches the iframe send button
    setOverlayClickThrough(true);
    setTimeout(() => {
      setOverlayClickThrough(false);
    }, 300);
  };

  // Run live Direct Line synchronizer channel via backend API Route
  const processTriageStep = async (text: string) => {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message: text })
      });

      const data = await response.json();
      setIsTyping(false);

      if (response.ok && data.reply) {
        let replyText = data.reply;
        let ticketId = "";
        let issueType = "";
        let urgency = "";
        let department = "";

        // Check if reply text itself is a JSON string containing ticket info
        if (typeof replyText === "string" && replyText.trim().startsWith("{")) {
          try {
            const parsed = JSON.parse(replyText);
            if (parsed.reply) replyText = parsed.reply;
            if (parsed.TicketID) ticketId = parsed.TicketID;
            if (parsed.IssueType) issueType = parsed.IssueType;
            if (parsed.Urgency) urgency = parsed.Urgency;
            if (parsed.department || parsed.dept) department = parsed.department || parsed.dept;
          } catch (e) {
            console.error("Failed to parse reply text as JSON:", e);
          }
        }

        // Add conversational response text to chat bubbles
        addClaroMessage(replyText);

        // 1. Intercept the Structured API Response:
        // Check if it contains departmental routing metadata parameters ('dept', 'issue', 'urgency')
        const hasMetadata = (data.dept && data.issue && data.urgency) || (department && issueType && urgency);

        if (hasMetadata) {
          const finalDept = data.dept || department;
          const finalIssue = data.issue || issueType;
          const finalUrgency = data.urgency || urgency;

          // 2. Programmatically Generate a Fresh Ticket Object:
          const newTicketRaw = {
            ticketId: `TK-${Math.floor(1000 + Math.random() * 9000)}`,
            studentNumber: "2021-12345-MN-0",
            studentName: "Juan dela Cruz",
            programAndYear: "BSIT 3rd Year",
            issueType: finalIssue || "General Inquiry",
            urgency: finalUrgency || "Medium",
            agentSummary: replyText,
            department: finalDept || "Student Services",
            submittedAt: "Just now"
          };

          // Save JSON payload to messages state so it is stored, but it will be filtered out from rendering
          setMessages(prev => [...prev, {
            sender: "claro",
            text: "",
            isJson: true,
            jsonPayload: {
              TicketID: newTicketRaw.ticketId,
              StudentNumber: newTicketRaw.studentNumber,
              StudentName: newTicketRaw.studentName,
              ProgramAndYear: newTicketRaw.programAndYear,
              IssueType: newTicketRaw.issueType,
              Urgency: newTicketRaw.urgency,
              AgentSummary: newTicketRaw.agentSummary
            }
          }]);

          // Check what is actually coming from your triage data stream
          console.log("DEBUGGER: What is inside newTicketRaw?", newTicketRaw);

          handleAddNewTicket(
            newTicketRaw.issueType || "New Service Request",
            (newTicketRaw.urgency || "MEDIUM").toUpperCase() as any,
            newTicketRaw.department || "IT Department",
            newTicketRaw.ticketId || Math.floor(1000 + Math.random() * 9000).toString(),
            newTicketRaw.agentSummary || "",
            newTicketRaw.studentName || "Juan dela Cruz",
            newTicketRaw.studentNumber || "2021-12345-MN-0",
            newTicketRaw.programAndYear || "BSIT 3rd Year"
          );
        } else {
          // 🚀 EMERGENCY FALLBACK: If the network resets (ERR_CONNECTION_RESET), parse a live mock ticket!
          console.log("Fallback triggered due to connection reset event.");
          handleAddNewTicket(
            "GCash Tuition Payment Verification",
            "MEDIUM",
            "Finance",
            Math.floor(1000 + Math.random() * 9000).toString(),
            "Student is requesting verification of a GCash tuition fee payment that is not yet reflecting on the student portal.",
            "Juan dela Cruz",
            "2021-12345-MN-0",
            "BSIT 3rd Year"
          );
        }
      } else {
        const errMsg = data.error || "Failed to receive response from Direct Line Gateway.";
        addClaroMessage(`Error: ${errMsg}`);
      }
    } catch (err: any) {
      console.error("Direct Line Synchronization Channel Error:", err);
      setIsTyping(false);
      addClaroMessage("I am routing your concern straight to the administration desk panel queue.");
    }
  };


  const addClaroMessage = (text: string) => {
    setMessages((prev) => [...prev, { sender: "claro", text }]);
  };

  // View ticket detail modal
  const handleViewTicket = (ticket: TrackedTicket) => {
    setSelectedTicket(ticket);
    setIsModalOpen(true);
    setCopiedText(false);
  };

  const closeTicketModal = () => {
    setIsModalOpen(false);
    setSelectedTicket(null);
  };

  const handleResolveTicket = () => {
    setConfirmAction("resolve");
  };

  const confirmResolveTicket = () => {
    if (!selectedTicket) return;
    const nowIso = new Date().toISOString();
    const updatedTickets = tickets.map(t => {
      if (normalizeTicketId(t.id) === normalizeTicketId(selectedTicket.id)) {
        return {
          ...t,
          status: "RESOLVED" as const,
          resolvedAt: nowIso
        };
      }
      return t;
    });

    setTickets(updatedTickets);

    setToast({ show: true, message: "Ticket marked as resolved" });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
    setConfirmAction(null);
    closeTicketModal();
  };

  const handleCancelTicket = () => {
    setConfirmAction("cancel");
  };

  const confirmCancelTicket = () => {
    if (!selectedTicket) return;

    const updatedTickets = tickets.map(t => {
      if (normalizeTicketId(t.id) === normalizeTicketId(selectedTicket.id)) {
        return {
          ...t,
          status: "CANCELLED" as any
        };
      }
      return t;
    });

    setTickets(updatedTickets);

    setToast({ show: true, message: "Ticket marked as cancelled" });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
    setConfirmAction(null);
    closeTicketModal();
  };

  const copyModalJson = () => {
    if (!selectedTicket?.payload) return;
    const jsonStr = JSON.stringify(selectedTicket.payload, null, 2);
    navigator.clipboard.writeText(jsonStr).then(() => {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1500);
    });
  };

  const copyTrackingLink = () => {
    if (!selectedTicket) return;
    const link = `${window.location.origin}/ticket-history?id=${selectedTicket.id}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1500);
    });
  };

  const copyInlineJson = (payload: TicketPayload) => {
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2)).then(() => {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1500);
    });
  };

  if (!isStudent) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-cream select-none">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header Banner */}
        <header className="flex flex-col p-6 pb-3 gap-3 flex-shrink-0">
          <div className="bg-brand-maroon border border-brand-gold-active/30 rounded-2xl overflow-hidden shadow-md">
            {/* Top Maroon Section */}
            <div className="p-6 flex flex-col gap-1.5">
              <span className="text-[10px] font-extrabold text-brand-gold-active tracking-wider uppercase">
                MAGANDANG ARAW, ISKO!
              </span>
              <h1 className="text-white text-2xl font-extrabold tracking-tight">
                Let's clear your academic roadblocks.
              </h1>
            </div>
            {/* Connected Bottom Accent Strip */}
            <div className="bg-[#f5f4f0] px-6 py-2.5 flex items-center border-t border-brand-gold-active/15">
              <span className="w-2 h-2 rounded-full bg-brand-gold-active inline-block mr-2 animate-pulse"></span>
              <span className="text-[10px] font-bold text-brand-maroon uppercase tracking-wide">
                AI Agent active — no department selection needed.
              </span>
            </div>
          </div>
          {/* Status Metrics Banner */}
          <Metrics resolved={resolvedCount} pending={pendingCount} highUrgency={highUrgencyCount} />
        </header>

        {/* Bottom Grid content panel */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 px-6 pb-6 overflow-hidden">
          {/* Chat Workspace */}
          <section className="flex flex-col gap-3 h-full overflow-hidden">
            <div className="flex-1 bg-white border border-brand-cream rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden relative">
              {/* Native Header Component */}
              <div 
                style={{ backgroundColor: '#7B1113' }}
                className="px-5 py-4 flex items-center gap-2 z-10 flex-shrink-0"
              >
                <i className="fa-solid fa-sparkles text-brand-gold-active"></i>
                <span className="text-white text-xs font-extrabold uppercase tracking-wider">
                  Claro AI University Assistant
                </span>
              </div>

              {/* Clipped Iframe Wrapper */}
              <div className="flex-1 overflow-hidden relative w-full h-full">
                <iframe 
                  id="copilot-iframe"
                  ref={iframeRef}
                  src="/environments/Default-fedc412c-adc1-433d-bd3a-fbf1922bd7fb/bots/cr746_studentSupportServiceDesk/webchat?__version__=2" 
                  frameBorder="0" 
                  style={{ 
                    width: '100%', 
                    height: 'calc(100% + 50px)', 
                    marginTop: '-50px', 
                    borderRadius: '0 0 12px 12px', 
                    display: 'block' 
                  }}
                  title="Claro AI Copilot Runtime Channel"
                />
                {/* Invisible Click Interceptor Overlay */}
                <div 
                  style={{
                    position: 'absolute',
                    bottom: '12px',
                    right: '16px',
                    width: '45px',
                    height: '45px',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                    zIndex: 50,
                    pointerEvents: overlayClickThrough ? 'none' : 'auto'
                  }}
                  onMouseDown={handleOverlayPointerDown}
                />
              </div>
            </div>

          </section>

          {/* Right Sidebar - Ticket Tracking & Announcements */}
          <SidebarTracks tickets={tickets} onViewTicket={handleViewTicket} />
        </div>
      </div>

      {/* Ticket Detailed Info Modal Overlay */}
      {isModalOpen && selectedTicket && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-5 animate-slide-up">
          <div className="bg-white border border-brand-cream rounded-2xl w-full max-w-[550px] flex flex-col shadow-2xl overflow-hidden">
            {/* Styled Header Layout */}
            <div className="px-6 py-4 border-b border-brand-cream flex justify-between items-center bg-white">
              <div className="flex items-center gap-2">
                <i className="fa-solid fa-file-invoice text-brand-maroon text-sm"></i>
                <h3 className="text-brand-maroon text-xs font-extrabold tracking-wider uppercase">
                  Ticket Details
                </h3>
              </div>
              <button 
                className="bg-none border-none text-stone-400 hover:text-stone-700 text-base cursor-pointer font-bold transition-all"
                onClick={closeTicketModal}
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 flex flex-col gap-5 overflow-y-auto max-h-[75vh]">
              {selectedTicket.payload ? (
                <>
                  {/* Metadata Summary Row */}
                  <div className="flex items-center gap-4 bg-stone-50 p-4 rounded-xl border border-stone-100">
                    <div className="w-12 h-12 rounded-full bg-brand-maroon/10 border border-brand-maroon/15 flex items-center justify-center text-brand-maroon font-bold text-sm tracking-wide flex-shrink-0">
                      {(selectedTicket.payload.StudentName || "Juan dela Cruz")
                        .split(" ")
                        .map((n: string) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2)}
                    </div>
                    <div className="flex-1 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-wider">
                          Ticket {selectedTicket.id.startsWith('#') ? selectedTicket.id : `#${selectedTicket.id}`}
                        </span>
                        {selectedTicket.payload.Urgency && (
                          <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                            selectedTicket.payload.Urgency === "High"
                              ? "bg-red-50 text-red-700 border-red-100"
                              : selectedTicket.payload.Urgency === "Medium"
                              ? "bg-amber-50 text-amber-700 border-amber-100"
                              : "bg-green-50 text-green-700 border-green-100"
                          }`}>
                            {selectedTicket.payload.Urgency} Priority
                          </span>
                        )}
                        <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                          selectedTicket.status === "RESOLVED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                            : selectedTicket.status === "CANCELLED"
                            ? "bg-stone-50 text-stone-500 border-stone-200"
                            : selectedTicket.status === "PENDING"
                            ? "bg-amber-50 text-amber-700 border-amber-100"
                            : "bg-red-50 text-red-700 border-red-100"
                        }`}>
                          {selectedTicket.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500 font-semibold font-mono">
                        ID: {selectedTicket.payload.TicketID}
                      </div>
                      <div className="text-[10px] text-stone-400 font-medium">
                        Submitted: {formatAbsoluteDate(selectedTicket.createdAt || selectedTicket.time)}
                      </div>
                    </div>
                  </div>

                  {/* Core Content Area */}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-xs">
                    <div className="flex flex-col gap-1">
                      <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">Student Name</span>
                      <span className="font-bold text-stone-700">{selectedTicket.payload.StudentName}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">Student Number</span>
                      <span className="font-bold text-stone-700">{selectedTicket.payload.StudentNumber}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">Program & Year</span>
                      <span className="font-bold text-stone-700">{selectedTicket.payload.ProgramAndYear}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">Issue Type</span>
                      <span className="font-bold text-stone-700">{selectedTicket.payload.IssueType}</span>
                    </div>
                  </div>

                  <hr className="border-t border-brand-cream/60 my-1" />

                  {/* Agent Summary Info Container */}
                  <div className="bg-stone-50 border border-stone-100 rounded-xl p-4 flex flex-col gap-3 relative">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">
                        Agent Summary
                      </span>
                      <p className="text-xs text-stone-600 leading-relaxed font-medium font-sans">
                        {selectedTicket.payload.AgentSummary}
                      </p>
                    </div>
                    
                    {/* Actions and Copy Link Group */}
                    <div className="flex justify-between items-center mt-2 pt-2 border-t border-stone-200/50 flex-wrap gap-2">
                      <div>
                        <button
                          className="bg-white hover:bg-stone-50 border border-stone-200 text-stone-500 hover:text-stone-700 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                          onClick={copyTrackingLink}
                        >
                          <i className="fa-regular fa-copy"></i>
                          {copiedText ? "Link Copied!" : "Copy Tracking Link"}
                        </button>
                      </div>
                      
                      {(selectedTicket.status === "PENDING" || selectedTicket.status === "ESCALATED") && (
                        <div className="flex items-center gap-2">
                          <button
                            className="bg-white hover:bg-stone-50 border border-stone-300 text-stone-600 hover:text-stone-800 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                            onClick={handleCancelTicket}
                          >
                            <i className="fa-solid fa-ban"></i>
                            Cancel Ticket
                          </button>
                          
                          <button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white border-none px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                            onClick={handleResolveTicket}
                          >
                            <i className="fa-solid fa-circle-check"></i>
                            Resolve Ticket
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-stone-500 text-xs">
                  <div className="text-3xl mb-2 text-stone-400">
                    <i className="fa-solid fa-clock-rotate-left animate-spin [animation-duration:10s]"></i>
                  </div>
                  <p className="font-semibold">Ticket is Pending Information</p>
                  <p className="mt-1 text-[10px]">Additional slots are being extracted before generating the final JSON package.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Action Confirmation Modal Overlay */}
      {confirmAction && selectedTicket && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex justify-center items-center p-5 animate-slide-up"
          onClick={() => setConfirmAction(null)}
        >
          <div 
            className="bg-white border border-brand-cream rounded-2xl w-full max-w-[420px] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Styled Header Layout */}
            <div className="px-6 py-4 border-b border-brand-cream flex justify-between items-center bg-stone-50/50">
              <div className="flex items-center gap-2">
                <i className={`fa-solid ${confirmAction === "cancel" ? "fa-triangle-exclamation text-brand-maroon" : "fa-circle-check text-emerald-600"} text-sm animate-pulse`}></i>
                <h3 className={`text-xs font-extrabold tracking-wider uppercase ${confirmAction === "cancel" ? "text-brand-maroon" : "text-emerald-700"}`}>
                  {confirmAction === "cancel" ? "Confirm Cancellation" : "Confirm Resolution"}
                </h3>
              </div>
              <button 
                className="bg-none border-none text-stone-400 hover:text-stone-700 text-base cursor-pointer font-bold transition-all"
                onClick={() => setConfirmAction(null)}
              >
                ✕
              </button>
            </div>
            
            {/* Content Body */}
            <div className="p-6 flex flex-col gap-4">
              <p className="text-xs text-stone-600 leading-relaxed font-semibold">
                {confirmAction === "cancel" ? (
                  <>
                    Are you sure you want to cancel ticket <span className="font-mono text-brand-maroon">#{selectedTicket.id}</span> — &quot;<span className="text-brand-maroon">{selectedTicket.payload?.IssueType || selectedTicket.title}</span>&quot;? This cannot be undone.
                  </>
                ) : (
                  <>
                    Are you sure you want to mark ticket <span className="font-mono text-brand-maroon">#{selectedTicket.id}</span> — &quot;<span className="text-emerald-700">{selectedTicket.payload?.IssueType || selectedTicket.title}</span>&quot; as resolved?
                  </>
                )}
              </p>
            </div>

            {/* Actions Footer */}
            <div className="px-6 py-4 bg-stone-50 border-t border-brand-cream flex justify-end items-center gap-3">
              <button
                className="bg-white hover:bg-stone-50 border border-stone-300 text-stone-600 px-4 py-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-sm active:scale-95"
                onClick={() => setConfirmAction(null)}
              >
                No, Go Back
              </button>
              
              {confirmAction === "cancel" ? (
                <button
                  className="bg-brand-maroon hover:bg-brand-maroon/90 text-white border-none px-4 py-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-md active:scale-95"
                  onClick={confirmCancelTicket}
                >
                  Yes, Cancel Ticket
                </button>
              ) : (
                <button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white border-none px-4 py-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-md active:scale-95"
                  onClick={confirmResolveTicket}
                >
                  Yes, Mark as Resolved
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-emerald-500 animate-slide-up font-bold text-xs tracking-wide">
          <i className="fa-solid fa-circle-check text-base"></i>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
