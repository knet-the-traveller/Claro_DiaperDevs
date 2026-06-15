"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { formatAbsoluteDate } from "@/utils/dateUtils";
import { initialSharedTickets } from "@/utils/initialTickets";
import { normalizeTicketId, deduplicateTickets } from "@/utils/ticketUtils";
import { useTickets } from "@/context/TicketContext";

interface ConversationMessage {
  sender: "Student" | "AI";
  text: string;
  time: string;
}

interface Milestone {
  event: string;
  time: string;
  color?: string;
}

interface EscalatedTicket {
  id: string;
  studentName: string;
  studentNo: string;
  studentMeta: string;
  issueType: string;
  urgency: "High" | "Medium" | "Low";
  summary: string;
  transcript: ConversationMessage[];
  milestones: Milestone[];
  department: string;
  status?: "ESCALATED" | "RESOLVED" | "PENDING" | "CANCELLED";
  createdAt?: string;
  resolvedAt?: string;
  triageTime?: number;
  wasEscalated?: boolean;
}

const departmentTitles: Record<string, string> = {
  "IT Department": "IT Department — Escalated Tickets",
  "Registrar": "Registrar — Escalated Tickets",
  "Finance": "Finance — Escalated Tickets",
  "Medical Services": "Medical Services — Escalated Tickets",
  "Student Services": "Student Services — Escalated Tickets"
};

const triageTimes: Record<string, string> = {
  "IT Department": "2.5h",
  "Registrar": "4.0h",
  "Finance": "3.0h",
  "Medical Services": "1.5h",
  "Student Services": "3.2h"
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const { tickets, setTickets } = useTickets();
  const [currentDept, setCurrentDept] = useState<string>("IT Department");
  const [selectedTicket, setSelectedTicket] = useState<EscalatedTicket | null>(null);
  const [escalations, setEscalations] = useState<EscalatedTicket[]>([]);
  const [deflectedCounts, setDeflectedCounts] = useState<Record<string, number>>({
    "IT Department": 1,
    "Registrar": 3,
    "Finance": 1,
    "Medical Services": 8,
    "Student Services": 5
  });
  const [isStaff, setIsStaff] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: "" });

  const [urgencyFilter, setUrgencyFilter] = useState<"All" | "High" | "Medium" | "Low">("All");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [statusTab, setStatusTab] = useState<"ongoing" | "resolved">("ongoing");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Claro Reports Data & Derived Calculations
  const departmentsList = ["IT Department", "Registrar", "Finance", "Medical Services", "Student Services"];
  const urgencyLevels = ["High", "Medium", "Low"];

  const resolvedByAI = React.useMemo(() => {
    return escalations.filter(t => t.status === "RESOLVED" && !t.wasEscalated).length;
  }, [escalations]);

  const escalatedToStaff = React.useMemo(() => {
    return escalations.filter(t => t.status === "PENDING" || t.status === "ESCALATED").length;
  }, [escalations]);

  const resolvedByStaff = React.useMemo(() => {
    return escalations.filter(t => t.status === "RESOLVED" && t.wasEscalated).length;
  }, [escalations]);

  const departmentShareData = React.useMemo(() => {
    return departmentsList.map(dept => {
      // Must match the sidebar badge counts exactly (active escalated tickets)
      const count = escalations.filter(t => t.department === dept && t.status !== "RESOLVED" && t.status !== "CANCELLED").length;
      let color = "#3b82f6";
      if (dept === "IT Department") color = "#7b1113";
      else if (dept === "Registrar") color = "#f0b429";
      else if (dept === "Finance") color = "#a21caf";
      else if (dept === "Medical Services") color = "#10b981";
      return { name: dept, value: count, color };
    });
  }, [escalations]);

  const totalTickets = React.useMemo(() => {
    // Total Tickets Handled in the report equals the sum of the department chart
    return departmentShareData.reduce((sum, d) => sum + d.value, 0);
  }, [departmentShareData]);

  const resolvedByAIPercent = totalTickets > 0 ? (resolvedByAI / (totalTickets + resolvedByAI + resolvedByStaff)) * 100 : 0;
  const escalatedToStaffPercent = totalTickets > 0 ? (escalatedToStaff / (totalTickets + resolvedByAI + resolvedByStaff)) * 100 : 0;

  const avgResolutionTime = React.useMemo(() => {
    const resolvedTickets = escalations.filter(t => t.status === "RESOLVED" && t.createdAt && t.resolvedAt);
    if (resolvedTickets.length === 0) return "—";
    const totalTimeMs = resolvedTickets.reduce((sum, t) => {
      const created = new Date(t.createdAt!).getTime();
      const resolved = new Date(t.resolvedAt!).getTime();
      return sum + Math.max(0, resolved - created);
    }, 0);
    const avgHours = totalTimeMs / (1000 * 60 * 60) / resolvedTickets.length;
    return `${avgHours.toFixed(1)}h`;
  }, [escalations]);

  const urgencyBreakdownData = React.useMemo(() => {
    return urgencyLevels.map(level => {
      const count = escalations.filter(t => t.urgency === level && t.status !== "RESOLVED" && t.status !== "CANCELLED").length;
      let color = "#10b981"; // Low
      if (level === "High") color = "#ef4444";
      else if (level === "Medium") color = "#f59e0b";
      return { name: level, value: count, color };
    });
  }, [escalations]);

  const resolvedVsEscalatedData = React.useMemo(() => {
    return departmentsList.map(dept => {
      const resolved = escalations.filter(t => t.department === dept && t.status === "RESOLVED" && !t.wasEscalated).length;
      const escalated = escalations.filter(t => t.department === dept && (t.status === "PENDING" || t.status === "ESCALATED" || (t.status === "RESOLVED" && t.wasEscalated))).length;
      return { dept, resolved, escalated };
    });
  }, [escalations]);

  const avgTriageTimeData = React.useMemo(() => {
    return departmentsList.map(dept => {
      const deptTickets = escalations.filter(t => t.department === dept);
      const totalTriageTime = deptTickets.reduce((sum, t) => {
        if (typeof t.triageTime === "number") {
          return sum + t.triageTime;
        }
        const baselineStr = triageTimes[dept] || "3.0h";
        return sum + (parseFloat(baselineStr) || 3.0);
      }, 0);
      
      const avgValue = deptTickets.length > 0 ? totalTriageTime / deptTickets.length : 0;
      const displayValue = deptTickets.length > 0 ? parseFloat(avgValue.toFixed(1)) : parseFloat(parseFloat(triageTimes[dept] || "3.0").toFixed(1));
      
      let color = "#3b82f6";
      if (dept === "IT Department") color = "#7b1113";
      else if (dept === "Registrar") color = "#f0b429";
      else if (dept === "Finance") color = "#a21caf";
      else if (dept === "Medical Services") color = "#10b981";
      return { name: dept, value: displayValue, color };
    });
  }, [escalations]);

  const ticketVolumeTrendData = React.useMemo(() => {
    const trend = [];
    const today = new Date("2026-06-14T18:35:29+08:00"); // Use current system date
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dayLabel = d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
      
      const count = escalations.filter(t => {
        if (!t.createdAt) return false;
        const tDate = new Date(t.createdAt);
        return tDate.getFullYear() === d.getFullYear() &&
               tDate.getMonth() === d.getMonth() &&
               tDate.getDate() === d.getDate();
      }).length;
      
      trend.push({ day: dayLabel, value: count });
    }
    return trend;
  }, [escalations]);

  // Derived Values
  const deptEscalations = escalations.filter(t => {
    if (t.department !== currentDept) return false;
    if (statusTab === "ongoing") {
      return t.status === "PENDING" || t.status === "ESCALATED" || !t.status;
    } else {
      return t.status === "RESOLVED" || t.status === "CANCELLED";
    }
  });

  const filteredEscalations = deptEscalations.filter(t => {
    if (urgencyFilter === "All") return true;
    return t.urgency.toLowerCase() === urgencyFilter.toLowerCase();
  });

  const getTicketTime = (t: EscalatedTicket) => {
    if (t.createdAt) {
      const d = new Date(t.createdAt);
      if (!isNaN(d.getTime())) return d.getTime();
    }
    // Fallback: milestone time or 0
    const timeStr = t.milestones?.[0]?.time || "";
    if (timeStr && timeStr !== "Just now") {
      const d = new Date(timeStr);
      if (!isNaN(d.getTime())) return d.getTime();
    }
    return 0;
  };

  const sortedAndFilteredEscalations = [...filteredEscalations].sort((a, b) => {
    const timeA = getTicketTime(a);
    const timeB = getTicketTime(b);
    return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
  });

  // Synchronize context tickets to admin page escalations state
  useEffect(() => {
    const mappedTickets = tickets.map((t: any) => {
      const payload = t.payload || {};
      const ticketIdString = t.id || payload.TicketID?.replace("TK-", "") || Math.floor(1000 + Math.random() * 9000).toString();
      const displayTime = t.createdAt ? formatAbsoluteDate(t.createdAt) : (t.time || "Just now");
      const milestoneTime = t.createdAt ? formatAbsoluteDate(t.createdAt) : (t.time === "Just now" ? "Jun 12, 06:23 AM" : t.time);
      
      let milestones = t.milestones || [
        { event: "Student reported issue", time: milestoneTime },
        { event: "AI extracted context & classified intent", time: milestoneTime },
        { event: `Escalated to ${t.department} queue`, time: milestoneTime }
      ];

      if (t.status === "RESOLVED" && !milestones.some((m: any) => m.event.includes("Resolved"))) {
        const resolvedTime = t.resolvedAt ? formatAbsoluteDate(t.resolvedAt) : milestoneTime;
        milestones = [
          ...milestones,
          { event: "Resolved by Staff Admin", time: resolvedTime, color: "green" }
        ];
      }

      const ticket: EscalatedTicket = {
        id: ticketIdString,
        studentName: payload.StudentName || "Juan dela Cruz",
        studentNo: payload.StudentNumber || "2021-12345-MN-0",
        studentMeta: payload.ProgramAndYear || "BSIT 3rd Year",
        issueType: t.title || payload.IssueType || "General Inquiry",
        urgency: (payload.Urgency || "Medium") as any,
        summary: payload.AgentSummary || "",
        transcript: t.transcript || [
          { sender: "Student", text: t.title || payload.IssueType || "Inquiry", time: displayTime },
          { sender: "AI", text: payload.AgentSummary || "", time: displayTime }
        ],
        milestones: milestones,
        department: (t.department === "IT" || t.department === "IT Department" || t.department === "IT Support") 
          ? "IT Department" 
          : (t.department === "Health Services" || t.department === "Medical Services") 
          ? "Medical Services" 
          : t.department === "Finance"
          ? "Finance"
          : t.department || "Student Services",
        status: t.status || "PENDING",
        createdAt: t.createdAt,
        resolvedAt: t.resolvedAt,
        triageTime: typeof t.triageTime === "number" ? t.triageTime : undefined,
        wasEscalated: t.wasEscalated !== undefined ? t.wasEscalated : (t.status !== "RESOLVED")
      };
      return ticket;
    });

    setEscalations(mappedTickets);
  }, [tickets]);

  // Authentication check
  useEffect(() => {
    const session = localStorage.getItem("claro_session");
    if (!session || session !== "staff") {
      router.push("/login");
    } else {
      setIsStaff(true);
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("claro_session");
    router.push("/login");
  };

  const handleViewTicket = (ticket: EscalatedTicket) => {
    setSelectedTicket(ticket);
  };

  const handleResolveTicket = () => {
    if (!selectedTicket) return;
    
    const isAlreadyResolved = selectedTicket.status === "RESOLVED";
    if (isAlreadyResolved) return;

    // 1. Trigger toast notification
    setToast({
      show: true,
      message: `Success: Ticket ${selectedTicket.id.startsWith('#') ? selectedTicket.id : `#${selectedTicket.id}`} has been marked as resolved and archived.`
    });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);

    // 2. Append an Entry to the Status Log Timeline (milestones)
    const newMilestone: Milestone = {
      event: "Resolved by Staff Admin",
      time: "Just now",
      color: "green"
    };

    const resolvedTimeStr = new Date().toISOString();

    setTickets((prev) => prev.map((t) => {
      if (normalizeTicketId(t.id) === normalizeTicketId(selectedTicket.id) || normalizeTicketId(t.payload?.TicketID) === normalizeTicketId(selectedTicket.id)) {
        return {
          ...t,
          status: "RESOLVED",
          resolvedAt: resolvedTimeStr,
          milestones: [...(t.milestones || []), newMilestone]
        };
      }
      return t;
    }));

    // Update selectedTicket state so drawer shows the updated button and milestones
    setSelectedTicket((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        status: "RESOLVED",
        resolvedAt: resolvedTimeStr,
        milestones: [...prev.milestones, newMilestone]
      };
    });

    // Increment deflected count for the active department
    setDeflectedCounts((prev) => ({
      ...prev,
      [currentDept]: prev[currentDept] + 1
    }));
  };

  const handleConfirmResolve = () => {
    handleResolveTicket();
    setShowConfirmModal(false);
  };

  if (!isStaff) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-cream select-none font-sans animate-fade-in relative">
      {/* Toast Notification */}
      {toast.show && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-emerald-500 animate-slide-up font-bold text-xs tracking-wide">
          <i className="fa-solid fa-circle-check text-sm"></i>
          <span>{toast.message}</span>
        </div>
      )}
      {/* Admin Sidebar Navigation Layout */}
      <aside className="w-[240px] bg-brand-maroon flex flex-col p-6 gap-6 h-screen flex-shrink-0">
        {/* Brand logo */}
        <div className="flex items-center gap-3 bg-transparent p-2">
          <Image 
            src="/claro-logo.png" 
            alt="Claro Logo" 
            width={32} 
            height={32} 
            className="object-contain"
          />
          <span className="text-xl font-bold text-white">Claro Admin</span>
        </div>

        {/* Staff Admin Profile Card */}
        <div className="flex flex-col gap-2.5 py-3 border-b border-white/10">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-[36px] h-[36px] bg-brand-gold-active text-brand-maroon rounded-full flex justify-center items-center font-bold text-xs flex-shrink-0">
                SA
              </div>
              <div className="flex flex-col overflow-hidden text-left">
                <span className="text-xs font-semibold text-brand-cream truncate">Staff Admin</span>
                <span className="text-[9px] text-brand-maroon-light truncate">IT Department</span>
              </div>
            </div>
            {/* Logout button */}
            <button
              type="button"
              onClick={handleLogout}
              title="Log Out"
              className="text-brand-maroon-light hover:text-brand-cream hover:bg-white/10 p-2 rounded-lg transition-all border-none bg-transparent cursor-pointer flex-shrink-0"
            >
              <i className="fa-solid fa-right-from-bracket text-xs"></i>
            </button>
          </div>
        </div>

        {/* Departments link section */}
        <div className="flex flex-col gap-2 flex-1">
          <span className="text-[9px] font-extrabold text-brand-maroon-light/60 tracking-wider uppercase px-4 mb-1">
            DEPARTMENTS
          </span>
          <nav className="flex flex-col gap-1.5">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentDept("IT Department");
                setSelectedTicket(null);
                setUrgencyFilter("All");
                setSortOrder("newest");
                setStatusTab("ongoing");
              }}
              className={`flex items-center justify-between px-4 py-3 font-semibold text-sm rounded-xl transition-all ${
                currentDept === "IT Department"
                  ? "bg-brand-gold-active text-brand-maroon shadow-md"
                  : "text-brand-maroon-light hover:text-brand-cream hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-3">
                <i className="fa-solid fa-laptop-code"></i> IT Department
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                currentDept === "IT Department"
                  ? "bg-brand-maroon text-white"
                  : "bg-white/10 text-brand-cream"
              }`}>
                {escalations.filter(t => t.department === "IT Department" && t.status !== "RESOLVED" && t.status !== "CANCELLED").length}
              </span>
            </a>

            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentDept("Registrar");
                setSelectedTicket(null);
                setUrgencyFilter("All");
                setSortOrder("newest");
                setStatusTab("ongoing");
              }}
              className={`flex items-center justify-between px-4 py-3 font-semibold text-sm rounded-xl transition-all ${
                currentDept === "Registrar"
                  ? "bg-brand-gold-active text-brand-maroon shadow-md"
                  : "text-brand-maroon-light hover:text-brand-cream hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-3">
                <i className="fa-solid fa-file-invoice"></i> Registrar
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                currentDept === "Registrar"
                  ? "bg-brand-maroon text-white"
                  : "bg-white/10 text-brand-cream"
              }`}>
                {escalations.filter(t => t.department === "Registrar" && t.status !== "RESOLVED" && t.status !== "CANCELLED").length}
              </span>
            </a>

            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentDept("Finance");
                setSelectedTicket(null);
                setUrgencyFilter("All");
                setSortOrder("newest");
                setStatusTab("ongoing");
              }}
              className={`flex items-center justify-between px-4 py-3 font-semibold text-sm rounded-xl transition-all ${
                currentDept === "Finance"
                  ? "bg-brand-gold-active text-brand-maroon shadow-md"
                  : "text-brand-maroon-light hover:text-brand-cream hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-3">
                <i className="fa-solid fa-wallet"></i> Finance
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                currentDept === "Finance"
                  ? "bg-brand-maroon text-white"
                  : "bg-white/10 text-brand-cream"
              }`}>
                {escalations.filter(t => t.department === "Finance" && t.status !== "RESOLVED" && t.status !== "CANCELLED").length}
              </span>
            </a>

            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentDept("Medical Services");
                setSelectedTicket(null);
                setUrgencyFilter("All");
                setSortOrder("newest");
                setStatusTab("ongoing");
              }}
              className={`flex items-center justify-between px-4 py-3 font-semibold text-sm rounded-xl transition-all ${
                currentDept === "Medical Services"
                  ? "bg-brand-gold-active text-brand-maroon shadow-md"
                  : "text-brand-maroon-light hover:text-brand-cream hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-3">
                <i className="fa-solid fa-heart"></i> Medical Services
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                currentDept === "Medical Services"
                  ? "bg-brand-maroon text-white"
                  : "bg-white/10 text-brand-cream"
              }`}>
                {escalations.filter(t => t.department === "Medical Services" && t.status !== "RESOLVED" && t.status !== "CANCELLED").length}
              </span>
            </a>

            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentDept("Student Services");
                setSelectedTicket(null);
                setUrgencyFilter("All");
                setSortOrder("newest");
                setStatusTab("ongoing");
              }}
              className={`flex items-center justify-between px-4 py-3 font-semibold text-sm rounded-xl transition-all ${
                currentDept === "Student Services"
                  ? "bg-brand-gold-active text-brand-maroon shadow-md"
                  : "text-brand-maroon-light hover:text-brand-cream hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-3">
                <i className="fa-solid fa-users"></i> Student Services
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                currentDept === "Student Services"
                  ? "bg-brand-maroon text-white"
                  : "bg-white/10 text-brand-cream"
              }`}>
                {escalations.filter(t => t.department === "Student Services" && t.status !== "RESOLVED" && t.status !== "CANCELLED").length}
              </span>
            </a>

            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setCurrentDept("Claro Reports");
                setSelectedTicket(null);
              }}
              className={`flex items-center gap-3 px-4 py-3 font-semibold text-sm rounded-xl transition-all border-t border-white/5 pt-4 mt-2 ${
                currentDept === "Claro Reports"
                  ? "bg-brand-gold-active text-brand-maroon shadow-md animate-fade-in"
                  : "text-brand-maroon-light hover:text-brand-cream hover:bg-white/5"
              }`}
            >
              <i className="fa-solid fa-chart-column"></i> Claro Reports
            </a>
          </nav>
        </div>

        {/* Footer info label */}
        <div className="text-center text-[9px] text-brand-maroon-light/40 font-medium">
          Claro Admin Dashboard v1.2
        </div>
      </aside>

      {/* Main Workspace Area & Drawer Wrapper */}
      <div className="flex-1 flex w-full h-full overflow-hidden">
        {/* Left Workspace Panel: groups headers, metrics, and table queue log */}
        <div className={`p-6 overflow-y-auto h-full flex-1 transition-all duration-300 flex flex-col ${
          selectedTicket && currentDept !== "Claro Reports" ? "w-2/3" : "w-full"
        }`}>
          {currentDept === "Claro Reports" ? (
            /* Render Claro Reports Page */
            <div className="flex flex-col gap-6 w-full pb-6 animate-fade-in">
              {/* Header Banner */}
              <header className="pb-1 pt-0 flex-shrink-0 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-brand-maroon text-white flex justify-center items-center text-sm shadow-md">
                    <i className="fa-solid fa-chart-column text-brand-gold-active animate-pulse"></i>
                  </span>
                  <h1 className="text-brand-maroon text-lg font-extrabold tracking-tight">
                    Claro Reports — AI Performance Insights
                  </h1>
                </div>
              </header>

              {/* Top Summary Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Card 1: Total Tickets Handled */}
                <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-brand-maroon hover:-translate-y-1.5 hover:shadow-md transition-all duration-300 cursor-pointer">
                  <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Total Tickets Handled</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-extrabold text-brand-maroon">{totalTickets}</span>
                    <span className="text-[10px] text-stone-400 font-semibold bg-stone-50 px-2 py-0.5 rounded border border-stone-200">All Sessions</span>
                  </div>
                </div>
 
                {/* Card 2: Resolved by Claro AI */}
                <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-emerald-500 hover:-translate-y-1.5 hover:shadow-md transition-all duration-300 cursor-pointer">
                  <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Resolved by Claro AI</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-extrabold text-emerald-500">{resolvedByAI} <span className="text-xs font-semibold">({resolvedByAIPercent.toFixed(1)}%)</span></span>
                    <span className="text-[10px] text-stone-400 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">No Human Needed</span>
                  </div>
                </div>
 
                {/* Card 3: Avg. Resolution Time */}
                <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-amber-500 hover:-translate-y-1.5 hover:shadow-md transition-all duration-300 cursor-pointer">
                  <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Avg. Resolution Time</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-extrabold text-amber-500">{avgResolutionTime}</span>
                    <span className="text-[10px] text-stone-400 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">AI Processing</span>
                  </div>
                </div>
 
                {/* Card 4: Tickets Escalated to Staff */}
                <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-red-500 hover:-translate-y-1.5 hover:shadow-md transition-all duration-300 cursor-pointer">
                  <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Escalated to Staff</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-2xl font-extrabold text-red-500">{escalatedToStaff} <span className="text-xs font-semibold">({escalatedToStaffPercent.toFixed(1)}%)</span></span>
                    <span className="text-[10px] text-stone-400 font-semibold bg-red-50 px-2 py-0.5 rounded border border-red-200">Active Queue ({resolvedByStaff} resolved)</span>
                  </div>
                </div>
              </section>

              {/* Charts Grid */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Donut Chart: Tickets by Department */}
                <DonutChart
                  title="Tickets by Department"
                  data={departmentShareData}
                />

                {/* Donut Chart: Tickets by Urgency Level */}
                <DonutChart
                  title="Tickets by Urgency Level"
                  data={urgencyBreakdownData}
                />

                {/* Bar Chart: Resolved vs. Escalated by Department */}
                <GroupedBarChart
                  title="Resolved vs. Escalated by Department"
                  data={resolvedVsEscalatedData}
                />

                {/* Bar Chart: Avg. Triage Time by Department */}
                <SingleBarChart
                  title="Avg. Triage Time by Department"
                  unit="h"
                  data={avgTriageTimeData}
                />

                {/* Line Chart: Ticket Volume Trend (Last 7 Days) */}
                <LineChart
                  title="Ticket Volume Trend (Last 7 Days)"
                  data={ticketVolumeTrendData}
                />

                {/* Highlight Panel: Why Claro Works */}
                <div className="bg-white border border-brand-cream rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col gap-4">
                  <h3 className="text-xs font-extrabold text-brand-maroon uppercase tracking-wider">Why Claro Works</h3>
                  <div className="flex flex-col gap-3 justify-center h-full">
                    <div className="flex items-center gap-3 p-3 bg-[#fcfbf9] rounded-xl border border-brand-cream/50">
                      <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center text-sm">
                        <i className="fa-solid fa-bolt animate-pulse"></i>
                      </span>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Instant Response Time</span>
                        <span className="text-xs font-extrabold text-stone-750">Average response time under 15 seconds</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-[#fcfbf9] rounded-xl border border-brand-cream/50">
                      <span className="w-8 h-8 rounded-full bg-brand-maroon/10 text-brand-maroon flex items-center justify-center text-sm">
                        <i className="fa-solid fa-user-shield"></i>
                      </span>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Human Workload Reduction</span>
                        <span className="text-xs font-extrabold text-stone-750">{resolvedByAIPercent.toFixed(1)}% of tickets resolved with zero staff effort</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-[#fcfbf9] rounded-xl border border-brand-cream/50">
                      <span className="w-8 h-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center text-sm">
                        <i className="fa-solid fa-hourglass-half"></i>
                      </span>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Operational Hours Saved</span>
                        <span className="text-xs font-extrabold text-stone-750">Approximately {Math.round(resolvedByAI * 3.5)} administrative hours saved this week</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          ) : (
            /* normal queue log view */
            <>
              {/* Top Operational Performance Banner */}
              <header className="pb-1 pt-0 flex-shrink-0 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-brand-maroon text-white flex justify-center items-center text-sm shadow-md">
                      <i className="fa-solid fa-desktop"></i>
                    </span>
                    <h1 className="text-brand-maroon text-lg font-extrabold tracking-tight">
                      {departmentTitles[currentDept]}
                    </h1>
                  </div>
                </div>

                {/* Metrics Cards Row */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Card 1: Total Escalations */}
                  <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-red-500">
                    <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">
                      {currentDept === "IT Department" ? "Total IT Escalations" : `Total ${currentDept} Escalations`}
                    </span>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-2xl font-extrabold text-red-500">
                        {escalations.filter(t => t.department === currentDept && t.status !== "RESOLVED" && t.status !== "CANCELLED").length}
                      </span>
                      <span className="text-[10px] text-stone-400 font-semibold bg-red-50 px-2 py-0.5 rounded border border-red-200">Active Queue</span>
                    </div>
                  </div>

                  {/* Card 2: Deflected via FAQ */}
                  <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-emerald-500">
                    <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Deflected via FAQ</span>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-2xl font-extrabold text-emerald-500">
                        {deflectedCounts[currentDept]}
                      </span>
                      <span className="text-[10px] text-stone-400 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Resolution Rate</span>
                    </div>
                  </div>

                  {/* Card 3: Avg Triage Time */}
                  <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-amber-500">
                    <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Avg. Triage Time</span>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-2xl font-extrabold text-amber-500">
                        {triageTimes[currentDept]}
                      </span>
                      <span className="text-[10px] text-stone-400 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Efficiency Index</span>
                    </div>
                  </div>
                </section>
              </header>

              {/* High-Fidelity Escalated Tickets Table Log */}
              <main className="flex-1 pb-0 overflow-hidden flex flex-col">
                <div className="flex-1 bg-white border border-brand-cream rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden">
                  {/* Table Header block */}
                  <div className="px-4 py-2.5 border-b border-brand-cream flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-stone-50 bg-stone-50/50">
                    <div className="flex flex-col">
                      <span className="text-xs font-extrabold text-brand-maroon">Escalated Ticket Queue log</span>
                      <span className="text-[10px] text-stone-400">Triage packages automatically compiled by Claro AI</span>
                    </div>

                    {/* Filters and Sort controls */}
                    <div className="flex items-center gap-2">
                      {/* Ongoing / Resolved Toggle */}
                      <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-lg border border-brand-cream shadow-inner">
                        <button
                          onClick={() => setStatusTab("ongoing")}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer border-none ${
                            statusTab === "ongoing"
                              ? "bg-brand-maroon text-white shadow-sm"
                              : "bg-transparent text-stone-500 hover:text-brand-maroon hover:bg-stone-200/50"
                          }`}
                        >
                          Ongoing
                        </button>
                        <button
                          onClick={() => setStatusTab("resolved")}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer border-none ${
                            statusTab === "resolved"
                              ? "bg-brand-maroon text-white shadow-sm"
                              : "bg-transparent text-stone-500 hover:text-brand-maroon hover:bg-stone-200/50"
                          }`}
                        >
                          Resolved
                        </button>
                      </div>

                      <div className="h-4 w-[1px] bg-brand-cream"></div>

                      {/* Sort Direction Toggle */}
                      <button
                        onClick={() => setSortOrder(prev => prev === "newest" ? "oldest" : "newest")}
                        title={`Sort by: ${sortOrder === "newest" ? "Newest First" : "Oldest First"}`}
                        className="flex items-center justify-center w-7 h-7 rounded-lg border border-brand-cream bg-white text-stone-600 hover:bg-stone-50 active:scale-95 transition-all cursor-pointer shadow-sm"
                      >
                        <i className={`fa-solid fa-arrow-down transition-transform duration-300 ${sortOrder === "oldest" ? "rotate-180" : ""}`}></i>
                      </button>

                      <div className="h-4 w-[1px] bg-brand-cream"></div>

                      {/* Urgency Filter Chips */}
                      <div className="flex items-center gap-1.5">
                        {/* All */}
                        <button
                          onClick={() => setUrgencyFilter("All")}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                            urgencyFilter === "All"
                              ? "bg-brand-maroon text-white shadow-sm border border-brand-maroon"
                              : "bg-white text-stone-500 border border-brand-cream hover:bg-stone-50"
                          }`}
                        >
                          All
                        </button>
                        
                        {/* High */}
                        <button
                          onClick={() => setUrgencyFilter(urgencyFilter === "High" ? "All" : "High")}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                            urgencyFilter === "High"
                              ? "bg-red-500 text-white shadow-sm border border-red-500"
                              : "bg-red-50 text-red-650 border border-red-100 hover:bg-red-100/50"
                          }`}
                        >
                          High
                        </button>

                        {/* Medium */}
                        <button
                          onClick={() => setUrgencyFilter(urgencyFilter === "Medium" ? "All" : "Medium")}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                            urgencyFilter === "Medium"
                              ? "bg-amber-500 text-white shadow-sm border border-amber-500"
                              : "bg-amber-50 text-amber-655 border border-amber-100 hover:bg-amber-100/50"
                          }`}
                        >
                          Medium
                        </button>

                        {/* Low */}
                        <button
                          onClick={() => setUrgencyFilter(urgencyFilter === "Low" ? "All" : "Low")}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                            urgencyFilter === "Low"
                              ? "bg-emerald-500 text-white shadow-sm border border-emerald-500"
                              : "bg-emerald-50 text-emerald-655 border border-emerald-100 hover:bg-emerald-100/50"
                          }`}
                        >
                          Low
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Data table container */}
                  <div className="flex-1 overflow-auto">
                    {deptEscalations.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 text-stone-400 gap-3">
                        <div className={`w-[60px] h-[60px] rounded-2xl flex justify-center items-center text-2xl border ${
                          statusTab === "ongoing" 
                            ? "bg-emerald-50 text-emerald-500 border-emerald-100" 
                            : "bg-stone-50 text-stone-450 border-stone-200"
                        }`}>
                          <i className={statusTab === "ongoing" ? "fa-solid fa-circle-check" : "fa-solid fa-circle-info"}></i>
                        </div>
                        <div className="flex flex-col gap-1">
                          <p className="font-bold text-stone-800 text-sm">
                            {statusTab === "ongoing" ? "All Escalated Tickets Resolved" : "No Resolved Tickets Yet"}
                          </p>
                          <p className="text-[10px] text-stone-400 max-w-[280px]">
                            {statusTab === "ongoing"
                              ? `Great job! The active ${currentDept} escalation queue is currently empty.`
                              : `There are no resolved or cancelled tickets for the ${currentDept} department.`}
                          </p>
                        </div>
                      </div>
                    ) : sortedAndFilteredEscalations.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 text-stone-400 gap-3">
                        <div className="w-[60px] h-[60px] bg-stone-50 text-stone-450 rounded-2xl flex justify-center items-center text-2xl border border-stone-200">
                          <i className="fa-solid fa-triangle-exclamation"></i>
                        </div>
                        <div className="flex flex-col gap-1">
                          <p className="font-bold text-stone-850 text-sm">
                            {statusTab === "ongoing" ? `No ${urgencyFilter} Urgency Tickets` : `No Resolved ${urgencyFilter} Urgency Tickets`}
                          </p>
                          <p className="text-[10px] text-stone-400 max-w-[280px]">
                            {statusTab === "ongoing"
                              ? `There are no active tickets classified as ${urgencyFilter} urgency in the ${currentDept} queue.`
                              : `There are no resolved or cancelled tickets classified as ${urgencyFilter} urgency in the ${currentDept} queue.`}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-brand-cream text-[9px] uppercase text-stone-400 font-bold bg-stone-50/50">
                            <th className="p-3 w-[90px]">Ticket ID</th>
                            <th className="p-3 w-[180px]">Student / Account Details</th>
                            <th className="p-3 w-[130px]">Issue Type</th>
                            <th className="p-3 w-[90px]">Urgency</th>
                            <th className="p-3 w-[150px]">Date Submitted</th>
                            {statusTab === "resolved" && <th className="p-3 w-[150px]">Date Resolved</th>}
                            <th className="p-3">Agent Summary</th>
                            <th className="p-3 w-[70px] text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-cream">
                          {sortedAndFilteredEscalations.map((ticket) => {
                            const urgencyClass = 
                              ticket.urgency === "High"
                                ? "text-red-500 bg-red-50 border-red-200 font-extrabold"
                                : ticket.urgency === "Medium"
                                ? "text-amber-500 bg-amber-50 border-amber-200 font-bold"
                                : "text-emerald-500 bg-emerald-50 border-emerald-200 font-semibold";

                            const isSelected = selectedTicket?.id === ticket.id;

                            return (
                              <tr 
                                key={ticket.id}
                                className={`hover:bg-brand-cream/20 transition-colors text-xs text-stone-700 font-medium ${
                                  isSelected ? "bg-brand-cream/10 border-l-2 border-l-brand-gold-active" : ""
                                }`}
                              >
                                <td className="p-3 font-mono text-stone-400">
                                  {ticket.id.startsWith('#') ? ticket.id : `#${ticket.id}`}
                                </td>
                                <td className="p-3 flex flex-col gap-0.5">
                                  <span className="font-bold text-stone-850">{ticket.studentName}</span>
                                  <span className="text-[10px] text-stone-400">{ticket.studentNo} · {ticket.studentMeta}</span>
                                </td>
                                <td className="p-3 font-semibold text-brand-maroon">{ticket.issueType}</td>
                                <td className="p-3">
                                  <span className={`px-2 py-0.5 rounded-full border text-[10px] uppercase tracking-wide ${urgencyClass}`}>
                                    {ticket.urgency}
                                  </span>
                                </td>
                                <td className="p-3 text-stone-500">
                                  {ticket.createdAt ? formatAbsoluteDate(ticket.createdAt) : (ticket.milestones?.[0]?.time || "Just now")}
                                </td>
                                {statusTab === "resolved" && (
                                  <td className="p-3 text-stone-500">
                                    {ticket.status === "CANCELLED"
                                      ? "Cancelled"
                                      : ticket.resolvedAt
                                      ? formatAbsoluteDate(ticket.resolvedAt)
                                      : (ticket.milestones?.find(m => m.event.includes("Resolved"))?.time || "Just now")}
                                  </td>
                                )}
                                <td className="p-3 text-stone-500 leading-relaxed max-w-[220px] truncate" title={ticket.summary}>
                                  {ticket.summary}
                                </td>
                                <td className="p-3 text-right">
                                  <button
                                    onClick={() => handleViewTicket(ticket)}
                                    className="bg-transparent border-none text-brand-gold hover:text-brand-gold-active font-bold text-xs cursor-pointer transition-colors"
                                  >
                                    View &gt;
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </main>
            </>
          )}
        </div>

        {/* Right Drawer Sliding Sidebar Inspector - Full-height from top border to bottom boundary */}
        {selectedTicket && currentDept !== "Claro Reports" && (
          <div className="w-96 bg-white border-l border-slate-200 border-r-0 border-b-0 border-t-0 flex flex-col justify-between h-full relative flex-shrink-0 animate-slide-up transition-all duration-300">
            {/* Drawer Header */}
            <div className="px-4 py-2.5 border-b border-brand-cream flex justify-between items-start flex-shrink-0 bg-stone-50/50">
              <div className="flex flex-col">
                <h3 className="text-brand-maroon text-xs font-extrabold tracking-wider uppercase">Ticket Details</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-stone-400 font-mono">
                    {selectedTicket.id.startsWith('#') ? selectedTicket.id : `#${selectedTicket.id}`}
                  </span>
                  <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${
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
              </div>
              <button 
                onClick={() => setSelectedTicket(null)}
                className="text-stone-400 hover:text-stone-700 hover:bg-stone-100 p-1.5 rounded-lg transition-all border-none bg-transparent cursor-pointer flex items-center justify-center"
                title="Close details"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3.5 scrollbar-thin">
              {/* STUDENT Section */}
              <div className="bg-[#fcfbf9] border border-brand-cream/50 rounded-xl p-3 flex flex-col gap-1.5">
                <span className="text-[9px] font-bold text-stone-400 tracking-wider uppercase">STUDENT</span>
                <div className="flex flex-col gap-0.5 text-xs">
                  <span className="font-bold text-stone-850">{selectedTicket.studentName}</span>
                  <span className="text-stone-500 text-[10px]">{selectedTicket.studentNo} · {selectedTicket.studentMeta}</span>
                </div>
              </div>

              {/* ISSUE & URGENCY Row */}
              <div className="flex items-center justify-between bg-stone-50/50 p-2.5 border border-brand-cream/40 rounded-xl">
                <div className="flex flex-col">
                  <span className="text-[9px] font-bold text-stone-400 tracking-wider uppercase">ISSUE & URGENCY</span>
                  <span className="text-xs font-bold text-brand-maroon mt-0.5">{selectedTicket.issueType}</span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full border text-[9px] font-extrabold uppercase tracking-wide ${
                  selectedTicket.urgency === "High"
                    ? "text-red-500 bg-red-50 border-red-200"
                    : selectedTicket.urgency === "Medium"
                    ? "text-amber-500 bg-amber-50 border-amber-200"
                    : "text-emerald-500 bg-emerald-50 border-emerald-200"
                }`}>
                  {selectedTicket.urgency}
                </span>
              </div>

              {/* AI SUMMARY Card */}
              <div className="bg-[#fffdf0] border border-amber-200/60 rounded-xl p-3 flex flex-col gap-1.5 shadow-sm">
                <span className="text-[9px] font-bold text-amber-600 tracking-wider uppercase">AI SUMMARY</span>
                <p className="text-xs text-amber-900 leading-relaxed italic font-medium">
                  "{selectedTicket.summary}"
                </p>
              </div>

              {/* CONVERSATION Feed Transcript */}
              <div className="flex flex-col gap-2">
                <span className="text-[9px] font-bold text-stone-400 tracking-wider uppercase">CONVERSATION</span>
                <div className="flex flex-col gap-3 bg-stone-50/30 border border-brand-cream/30 p-3 rounded-xl max-h-[170px] overflow-y-auto scrollbar-thin">
                  {selectedTicket.transcript.map((msg, i) => {
                    const isStudent = msg.sender === "Student";
                    return (
                      <div key={i} className="flex gap-2 items-start">
                        <div className={`w-5 h-5 rounded-full flex justify-center items-center text-[9px] font-extrabold flex-shrink-0 ${
                          isStudent ? 'bg-brand-maroon text-white animate-pulse' : 'bg-brand-gold-active text-brand-maroon'
                        }`}>
                          {isStudent ? 'S' : 'AI'}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-[9px] font-bold text-stone-755">{msg.sender}</span>
                            <span className="text-[8px] text-stone-400 font-medium">{msg.time}</span>
                          </div>
                          <p className="text-xs text-stone-600 mt-0.5 leading-relaxed break-words font-medium">
                            {msg.text}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STATUS LOG Milestone List */}
              <div className="flex flex-col gap-2">
                <span className="text-[9px] font-bold text-stone-400 tracking-wider uppercase">STATUS LOG</span>
                <div className="flex flex-col gap-3 pl-3.5 relative border-l border-stone-200 ml-2 py-0.5">
                  {selectedTicket.milestones.map((m, i) => (
                    <div key={i} className="relative flex flex-col gap-0.5">
                      {/* Dynamic color dot marker */}
                      <span className={`absolute -left-[19.5px] top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
                        m.color === "green" ? "bg-emerald-500 animate-pulse" : "bg-blue-500"
                      }`}></span>
                      <span className="text-[10px] font-bold text-stone-700">{m.event}</span>
                      <span className="text-[9px] text-stone-400 font-medium">{m.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Action Footer Button - Full Width, stretches completely with no side gaps or roundings */}
            <div className="p-0 border-t border-slate-200 bg-white flex-shrink-0 mt-auto">
              <button 
                onClick={() => setShowConfirmModal(true)}
                disabled={selectedTicket.status === "RESOLVED" || selectedTicket.status === "CANCELLED"}
                className={`w-full py-3 font-bold text-xs cursor-pointer transition-all flex items-center justify-center border-none ${
                  selectedTicket.status === "RESOLVED"
                    ? "bg-emerald-600 text-white cursor-not-allowed"
                    : selectedTicket.status === "CANCELLED"
                    ? "bg-stone-400 text-white cursor-not-allowed"
                    : "bg-brand-maroon hover:bg-brand-maroon-hover text-white"
                }`}
              >
                {selectedTicket.status === "RESOLVED" 
                  ? "✓ Resolved" 
                  : selectedTicket.status === "CANCELLED" 
                  ? "Cancelled" 
                  : "Mark as Resolved"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Action Confirmation Modal Overlay */}
      {showConfirmModal && selectedTicket && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex justify-center items-center p-5 animate-slide-up"
          onClick={() => setShowConfirmModal(false)}
        >
          <div 
            className="bg-white border border-brand-cream rounded-2xl w-full max-w-[420px] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Styled Header Layout */}
            <div className="px-6 py-4 border-b border-brand-cream flex justify-between items-center bg-stone-50/50">
              <div className="flex items-center gap-2">
                <i className="fa-solid fa-circle-check text-emerald-600 text-sm animate-pulse"></i>
                <h3 className="text-xs font-extrabold tracking-wider uppercase text-emerald-700">
                  Confirm Resolution
                </h3>
              </div>
              <button 
                className="bg-none border-none text-stone-400 hover:text-stone-700 text-base cursor-pointer font-bold transition-all"
                onClick={() => setShowConfirmModal(false)}
              >
                ✕
              </button>
            </div>
            
            {/* Content Body */}
            <div className="p-6 flex flex-col gap-4">
              <p className="text-xs text-stone-600 leading-relaxed font-semibold">
                Are you sure you want to mark ticket <span className="font-mono text-brand-maroon">#{selectedTicket.id.startsWith('#') ? selectedTicket.id : `#${selectedTicket.id}`}</span> — &quot;<span className="text-brand-maroon">{selectedTicket.issueType}</span>&quot; as resolved?
              </p>
            </div>

            {/* Actions Footer */}
            <div className="px-6 py-4 bg-stone-50 border-t border-brand-cream flex justify-end items-center gap-3">
              <button
                className="bg-white hover:bg-stone-50 border border-stone-300 text-stone-600 px-4 py-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-sm active:scale-95"
                onClick={() => setShowConfirmModal(false)}
              >
                No, Go Back
              </button>
              
              <button
                className="bg-emerald-600 hover:bg-emerald-700 text-white border-none px-4 py-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer shadow-md active:scale-95"
                onClick={handleConfirmResolve}
              >
                Yes, Mark as Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- CLARO REPORTS CHARTS COMPONENTS ---

interface DonutChartProps {
  data: { name: string; value: number; color: string }[];
  title: string;
}

function DonutChart({ data, title }: DonutChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const isTotalZero = total === 0;

  let accumulatedPercent = 0;

  return (
    <div className="bg-white border border-brand-cream rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col gap-4">
      <h3 className="text-xs font-extrabold text-brand-maroon uppercase tracking-wider">{title}</h3>
      <div className="flex flex-col sm:flex-row items-center gap-6 justify-center">
        {/* SVG Donut */}
        <div className="relative w-[160px] h-[160px] flex items-center justify-center flex-shrink-0">
          <svg width="160" height="160" viewBox="0 0 160 160" className="transform -rotate-90">
            <circle cx="80" cy="80" r="50" fill="transparent" stroke="#f5f4f0" strokeWidth="16" />
            {!isTotalZero && data.map((slice, idx) => {
              const percent = slice.value / total;
              const strokeLength = percent * 314.16;
              const strokeOffset = 314.16 - (accumulatedPercent * 314.16);
              accumulatedPercent += percent;

              const isHovered = hoveredIndex === idx;

              return (
                <circle
                  key={idx}
                  cx={80}
                  cy={80}
                  r="50"
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isHovered ? 20 : 16}
                  strokeDasharray={`${strokeLength} 314.16`}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              );
            })}
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            {hoveredIndex !== null && !isTotalZero ? (
              <>
                <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider truncate max-w-[80px]">
                  {data[hoveredIndex].name}
                </span>
                <span className="text-xl font-extrabold text-brand-maroon mt-0.5">
                  {data[hoveredIndex].value}
                </span>
                <span className="text-[10px] font-semibold text-stone-500">
                  {((data[hoveredIndex].value / total) * 100).toFixed(1)}%
                </span>
              </>
            ) : (
              <>
                <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Total</span>
                <span className="text-2xl font-extrabold text-brand-maroon mt-0.5">{total}</span>
                <span className="text-[10px] text-stone-400">Tickets</span>
              </>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-2 min-w-[120px]">
          {data.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-2 px-2 py-1 rounded-lg transition-all cursor-pointer ${
                hoveredIndex === idx ? "bg-stone-50" : ""
              }`}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }}></span>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-stone-750 truncate max-w-[100px]">{item.name}</span>
                <span className="text-[9px] text-stone-400 font-semibold">{item.value} tickets</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface GroupedBarChartProps {
  data: {
    dept: string;
    resolved: number;
    escalated: number;
  }[];
  title: string;
}

function GroupedBarChart({ data, title }: GroupedBarChartProps) {
  const [hoveredBar, setHoveredBar] = useState<{ idx: number; type: 'resolved' | 'escalated' } | null>(null);
  const maxVal = Math.max(...data.map(d => Math.max(d.resolved, d.escalated)), 1);
  const roundedMax = Math.ceil(maxVal / 2) * 2; // round to even number

  return (
    <div className="bg-white border border-brand-cream rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col gap-4">
      <h3 className="text-xs font-extrabold text-brand-maroon uppercase tracking-wider">{title}</h3>
      <div className="w-full h-[220px] relative flex items-end">
        {/* Y Axis Labels */}
        <div className="absolute left-0 bottom-8 top-0 w-8 flex flex-col justify-between text-[9px] font-bold text-stone-400 pr-2 border-r border-stone-100">
          <span>{roundedMax}</span>
          <span>{roundedMax / 2}</span>
          <span>0</span>
        </div>

        {/* Chart Content Area */}
        <div className="flex-1 ml-8 bottom-0 top-0 h-full flex flex-col justify-between pb-8 relative">
          {/* Horizontal Grid Lines */}
          <div className="absolute left-0 right-0 top-0 bottom-8 flex flex-col justify-between pointer-events-none">
            <div className="border-t border-dashed border-stone-100 w-full h-[1px]"></div>
            <div className="border-t border-dashed border-stone-100 w-full h-[1px]"></div>
            <div className="border-t border-stone-200 w-full h-[1px]"></div>
          </div>

          {/* Bar Columns Container */}
          <div className="absolute left-4 right-4 top-4 bottom-8 flex justify-around items-end">
            {data.map((item, idx) => {
              const resHeight = (item.resolved / roundedMax) * 100;
              const escHeight = (item.escalated / roundedMax) * 100;

              return (
                <div key={idx} className="flex flex-col items-center w-24">
                  {/* Pair of Bars */}
                  <div className="flex items-end gap-1.5 h-[120px] justify-center w-full">
                    {/* Resolved Bar */}
                    <div className="relative group h-full flex items-end">
                      <div
                        style={{ height: `${resHeight}%` }}
                        className={`w-4 bg-emerald-500 rounded-t cursor-pointer transition-all duration-300 hover:bg-emerald-600 ${
                          hoveredBar?.idx === idx && hoveredBar?.type === 'resolved' ? 'scale-x-[1.2]' : ''
                        }`}
                        onMouseEnter={() => setHoveredBar({ idx, type: 'resolved' })}
                        onMouseLeave={() => setHoveredBar(null)}
                      />
                      {hoveredBar?.idx === idx && hoveredBar?.type === 'resolved' && (
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 z-20 bg-stone-800 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-lg whitespace-nowrap">
                          Resolved: {item.resolved}
                        </div>
                      )}
                    </div>

                    {/* Escalated Bar */}
                    <div className="relative group h-full flex items-end">
                      <div
                        style={{ height: `${escHeight}%` }}
                        className={`w-4 bg-brand-maroon rounded-t cursor-pointer transition-all duration-300 hover:bg-brand-maroon/80 ${
                          hoveredBar?.idx === idx && hoveredBar?.type === 'escalated' ? 'scale-x-[1.2]' : ''
                        }`}
                        onMouseEnter={() => setHoveredBar({ idx, type: 'escalated' })}
                        onMouseLeave={() => setHoveredBar(null)}
                      />
                      {hoveredBar?.idx === idx && hoveredBar?.type === 'escalated' && (
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 z-20 bg-stone-800 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-lg whitespace-nowrap">
                          Escalated: {item.escalated}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* X Axis Labels */}
        <div className="absolute left-8 right-0 bottom-0 h-8 flex justify-around items-center pt-2">
          {data.map((item, idx) => (
            <span key={idx} className="text-[9px] font-bold text-stone-500 text-center w-24 truncate" title={item.dept}>
              {item.dept.replace(" Department", "").replace(" Services", "")}
            </span>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 items-center justify-center text-[10px] font-bold text-stone-500 mt-2">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded"></span>
          <span>Resolved by AI</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-brand-maroon rounded"></span>
          <span>Escalated to Staff</span>
        </div>
      </div>
    </div>
  );
}

interface SingleBarChartProps {
  data: { name: string; value: number; color: string }[];
  title: string;
  unit: string;
}

function SingleBarChart({ data, title, unit }: SingleBarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...data.map(d => d.value), 1);
  const roundedMax = Math.ceil(maxVal);

  return (
    <div className="bg-white border border-brand-cream rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col gap-4">
      <h3 className="text-xs font-extrabold text-brand-maroon uppercase tracking-wider">{title}</h3>
      <div className="w-full h-[220px] relative flex items-end">
        {/* Y Axis Labels */}
        <div className="absolute left-0 bottom-8 top-0 w-8 flex flex-col justify-between text-[9px] font-bold text-stone-400 pr-2 border-r border-stone-100">
          <span>{roundedMax}{unit}</span>
          <span>{(roundedMax / 2).toFixed(1)}{unit}</span>
          <span>0{unit}</span>
        </div>

        {/* Chart Content Area */}
        <div className="flex-1 ml-8 bottom-0 top-0 h-full flex flex-col justify-between pb-8 relative">
          {/* Horizontal Grid Lines */}
          <div className="absolute left-0 right-0 top-0 bottom-8 flex flex-col justify-between pointer-events-none">
            <div className="border-t border-dashed border-stone-100 w-full h-[1px]"></div>
            <div className="border-t border-dashed border-stone-100 w-full h-[1px]"></div>
            <div className="border-t border-stone-200 w-full h-[1px]"></div>
          </div>

          {/* Bar Columns Container */}
          <div className="absolute left-4 right-4 top-4 bottom-8 flex justify-around items-end">
            {data.map((item, idx) => {
              const heightPercent = (item.value / roundedMax) * 100;

              return (
                <div key={idx} className="flex flex-col items-center w-24">
                  <div className="relative group flex items-end h-[120px] justify-center w-full">
                    <div
                      style={{ height: `${heightPercent}%`, backgroundColor: item.color }}
                      className="w-6 rounded-t cursor-pointer transition-all duration-300 hover:opacity-80"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                    {hoveredIdx === idx && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 z-20 bg-stone-800 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-lg whitespace-nowrap">
                        {item.value}{unit}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* X Axis Labels */}
        <div className="absolute left-8 right-0 bottom-0 h-8 flex justify-around items-center pt-2">
          {data.map((item, idx) => (
            <span key={idx} className="text-[9px] font-bold text-stone-500 text-center w-24 truncate" title={item.name}>
              {item.name.replace(" Department", "").replace(" Services", "")}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

interface LineChartProps {
  data: { day: string; value: number }[];
  title: string;
}

function LineChart({ data, title }: LineChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const roundedMax = Math.ceil(maxVal / 5) * 5;

  const width = 450;
  const height = 140;
  const padding = 20;

  // Calculate coordinates
  const points = data.map((d, i) => {
    const x = padding + (i * (width - 2 * padding)) / (data.length - 1);
    const y = height - padding - ((d.value / roundedMax) * (height - 2 * padding));
    return { x, y, val: d.value, label: d.day };
  });

  // Path strings
  const pathD = points.reduce((path, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${path} L ${p.x} ${p.y}`;
  }, '');

  const areaD = points.length > 0 
    ? `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`
    : '';

  return (
    <div className="bg-white border border-brand-cream rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col gap-4">
      <h3 className="text-xs font-extrabold text-brand-maroon uppercase tracking-wider">{title}</h3>
      <div className="w-full relative">
        <svg viewBox={`0 0 ${width} ${height + 20}`} className="w-full overflow-visible">
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7b1113" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#7b1113" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid Lines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#f5f4f0" strokeDasharray="3 3" />
          <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="#f5f4f0" strokeDasharray="3 3" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#e5e4df" />

          {/* Area Fill */}
          {areaD && <path d={areaD} fill="url(#areaGrad)" />}

          {/* Line Path */}
          {pathD && <path d={pathD} fill="none" stroke="#7b1113" strokeWidth="2.5" strokeLinecap="round" />}

          {/* Data Points */}
          {points.map((p, idx) => (
            <g key={idx}>
              <circle
                cx={p.x}
                cy={p.y}
                r={hoveredPoint === idx ? 6 : 4}
                fill={hoveredPoint === idx ? "#f0b429" : "#7b1113"}
                stroke="white"
                strokeWidth="1.5"
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHoveredPoint(idx)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
              {hoveredPoint === idx && (
                <g>
                  {/* Tooltip background */}
                  <rect
                    x={p.x - 30}
                    y={p.y - 32}
                    width="60"
                    height="20"
                    rx="4"
                    fill="#1c1917"
                    className="shadow-md"
                  />
                  {/* Tooltip text */}
                  <text
                    x={p.x}
                    y={p.y - 19}
                    textAnchor="middle"
                    fill="white"
                    fontSize="9"
                    fontWeight="bold"
                  >
                    {p.val} tkt
                  </text>
                </g>
              )}
            </g>
          ))}

          {/* X Axis Labels */}
          {points.map((p, idx) => (
            <text
              key={idx}
              x={p.x}
              y={height + 10}
              textAnchor="middle"
              fill="#a8a29e"
              fontSize="8"
              fontWeight="bold"
            >
              {p.label}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

