"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { TicketPayload } from "@/types";
import { formatAbsoluteDate } from "@/utils/dateUtils";
import { initialSharedTickets } from "@/utils/initialTickets";
import { normalizeTicketId, deduplicateTickets } from "@/utils/ticketUtils";
import { useTickets } from "@/context/TicketContext";

interface HistoricalTicket {
  id: string;
  department: string;
  issueType: string;
  dateSubmitted: string;
  urgency: "High" | "Medium" | "Low";
  status: "RESOLVED" | "PENDING" | "ESCALATED" | "CANCELLED";
  payload: TicketPayload;
  createdAt?: string;
}

// Helper function to dynamically compile TicketPayload objects for mock tickets
const createMockPayload = (id: string, issueType: string, urgency: "High" | "Medium" | "Low", summary: string): TicketPayload => ({
  TicketID: `mock-uuid-${id}-4xxx-yxxx-xxxxxxxxxxxx`,
  StudentNumber: "2021-12345-MN-0",
  StudentName: "Juan dela Cruz",
  ProgramAndYear: "BSIT 3rd Year",
  IssueType: issueType as any,
  Urgency: urgency,
  AgentSummary: summary
});

// Expanded mock tickets database matching the required status & urgency mappings
const historicalTickets: HistoricalTicket[] = initialSharedTickets.map(t => ({
  id: t.id,
  department: t.department,
  issueType: t.title,
  dateSubmitted: t.createdAt ? formatAbsoluteDate(t.createdAt) : t.time,
  urgency: (t.payload?.Urgency || "Medium") as any,
  status: (t.status || "PENDING") as any,
  payload: (t.payload || {
    TicketID: t.id,
    StudentNumber: "2021-12345-MN-0",
    StudentName: "Juan dela Cruz",
    ProgramAndYear: "BSIT 3rd Year",
    IssueType: t.title as any,
    Urgency: "Medium",
    AgentSummary: ""
  }) as any
}));


export default function TicketHistoryPage() {
  const router = useRouter();
  const { tickets, setTickets } = useTickets();
  const [isStudent, setIsStudent] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<HistoricalTicket | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"resolve" | "cancel" | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [ticketsList, setTicketsList] = useState<HistoricalTicket[]>([]);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [selectedDept, setSelectedDept] = useState<string>("");
  const [resolvedCount, setResolvedCount] = useState(2);
  const [pendingCount, setPendingCount] = useState(1);
  const [highUrgencyCount, setHighUrgencyCount] = useState(1);
  const [medUrgencyCount, setMedUrgencyCount] = useState(5);
  const [lowUrgencyCount, setLowUrgencyCount] = useState(2);
  useEffect(() => {
    const converted = tickets.map((t: any) => ({
      id: t.id,
      department: t.department,
      issueType: t.title,
      dateSubmitted: t.createdAt ? formatAbsoluteDate(t.createdAt) : t.time,
      urgency: (t.payload?.Urgency || "Medium") as any,
      status: (t.status || "PENDING") as any,
      createdAt: t.createdAt,
      payload: t.payload || {
        TicketID: t.id,
        StudentNumber: "2021-12345-MN-0",
        StudentName: "Juan dela Cruz",
        ProgramAndYear: "BSIT 3rd Year",
        IssueType: t.title,
        Urgency: "Medium",
        AgentSummary: ""
      }
    }));

    setTicketsList(converted);

    // Calculate counters dynamically (case-insensitive)
    const resolved = tickets.filter((t: any) => t.status === "RESOLVED").length;
    const pending = tickets.filter((t: any) => t.status === "PENDING" || t.status === "ESCALATED").length;
    const high = tickets.filter((t: any) => t.payload?.Urgency === "High" || t.urgency === "high" || t.urgency === "High").length;
    const med = tickets.filter((t: any) => t.payload?.Urgency === "Medium" || t.urgency === "medium" || t.urgency === "Medium" || t.urgency === "Med" || t.urgency === "med").length;
    const low = tickets.filter((t: any) => t.payload?.Urgency === "Low" || t.urgency === "low" || t.urgency === "Low").length;

    setResolvedCount(resolved);
    setPendingCount(pending);
    setHighUrgencyCount(high);
    setMedUrgencyCount(med);
    setLowUrgencyCount(low);
  }, [tickets]);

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

  const handleFilterClick = (filterValue: string) => {
    setActiveFilter(prev => prev === filterValue ? null : filterValue);
  };

  const handleRowClick = (ticket: HistoricalTicket) => {
    setSelectedTicket(ticket);
    setIsModalOpen(true);
    setCopiedText(false);
  };

  const closeInspectorModal = () => {
    setIsModalOpen(false);
    setSelectedTicket(null);
  };

  const copyJsonPayload = () => {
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

  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: "" });

  const handleResolveTicket = () => {
    setConfirmAction("resolve");
  };

  const confirmResolveTicket = () => {
    if (!selectedTicket) return;
    const nowIso = new Date().toISOString();
    setTickets(prev => prev.map((t: any) => {
      if (normalizeTicketId(t.id) === normalizeTicketId(selectedTicket.id)) {
        return { ...t, status: "RESOLVED", resolvedAt: nowIso };
      }
      return t;
    }));

    setToast({ show: true, message: "Ticket marked as resolved" });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
    setConfirmAction(null);
    closeInspectorModal();
  };

  const handleCancelTicket = () => {
    setConfirmAction("cancel");
  };

  const confirmCancelTicket = () => {
    if (!selectedTicket) return;

    setTickets(prev => prev.map((t: any) => {
      if (normalizeTicketId(t.id) === normalizeTicketId(selectedTicket.id)) {
        return { ...t, status: "CANCELLED" };
      }
      return t;
    }));

    setToast({ show: true, message: "Ticket marked as cancelled" });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
    setConfirmAction(null);
    closeInspectorModal();
  };

  // Helper to parse dates for sorting
  const getTicketTime = (t: HistoricalTicket) => {
    if (t.createdAt) {
      const d = new Date(t.createdAt);
      if (!isNaN(d.getTime())) return d.getTime();
    }
    const d2 = new Date(t.dateSubmitted);
    if (!isNaN(d2.getTime())) return d2.getTime();
    return 0;
  };

  const departments = React.useMemo(() => {
    const depts = ticketsList.map(t => t.department).filter(Boolean);
    return Array.from(new Set(depts)).sort();
  }, [ticketsList]);

  const filteredAndSortedTickets = React.useMemo(() => {
    return ticketsList
      .filter(ticket => {
        // Status/Urgency Card Filter
        if (activeFilter) {
          const filterUpper = activeFilter.toUpperCase();
          const statusUpper = (ticket.status || "").toUpperCase();
          const urgencyUpper = (ticket.urgency || "").toUpperCase();

          let match = false;
          if (filterUpper === "RESOLVED") {
            match = statusUpper === "RESOLVED";
          } else if (filterUpper === "PENDING") {
            match = statusUpper === "PENDING" || statusUpper === "ESCALATED";
          } else if (filterUpper === "HIGH") {
            match = urgencyUpper === "HIGH";
          } else if (filterUpper === "MEDIUM" || filterUpper === "MED") {
            match = urgencyUpper === "MEDIUM" || urgencyUpper === "MED";
          } else if (filterUpper === "LOW") {
            match = urgencyUpper === "LOW";
          }
          if (!match) return false;
        }

        // Department Filter
        if (selectedDept) {
          if (ticket.department !== selectedDept) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const timeA = getTicketTime(a);
        const timeB = getTicketTime(b);
        if (sortOrder === "newest") {
          return timeB - timeA;
        } else {
          return timeA - timeB;
        }
      });
  }, [ticketsList, activeFilter, selectedDept, sortOrder]);

  if (!isStudent) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-cream select-none">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Workspace Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Dynamic Header Block (Cohesive Card Banner Design) */}
        <header className="p-6 pb-2 flex-shrink-0 flex flex-col">
          <div className="bg-brand-maroon border border-brand-gold-active/30 rounded-2xl overflow-hidden shadow-md">
            {/* Top Maroon Section */}
            <div className="p-6 flex flex-col gap-1.5">
              <span className="text-[10px] font-extrabold text-brand-gold-active tracking-wider uppercase">
                MAGANDANG ARAW, ISKO!
              </span>
              <h1 className="text-white text-2xl font-extrabold tracking-tight">
                Review your support history.
              </h1>
            </div>
            {/* Connected Bottom Accent Strip */}
            <div className="bg-[#f5f4f0] px-6 py-2.5 flex items-center border-t border-brand-gold-active/15">
              <span className="w-2 h-2 rounded-full bg-brand-gold-active inline-block mr-2 animate-pulse"></span>
              <span className="text-[10px] font-bold text-brand-maroon uppercase tracking-wide">
                Support history mode active — monitor your case statuses.
              </span>
            </div>
          </div>
        </header>

        {/* Workspace body */}
        <div className="flex-1 flex flex-col gap-6 px-6 pb-6 overflow-hidden">
          
          {/* Top Analytics Metrics Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 flex-shrink-0">
            {/* Card 1: Completed */}
            <div 
              onClick={() => handleFilterClick("RESOLVED")}
              className={`bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-emerald-500 transition-all duration-300 ease-in-out hover:-translate-y-1.5 hover:shadow-md cursor-pointer select-none ${
                activeFilter === "RESOLVED" ? "ring-2 ring-brand-gold-active scale-[1.02] bg-brand-cream/10 z-10" : ""
              }`}
            >
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">COMPLETED</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-emerald-500">
                  {resolvedCount}
                </span>
                <span className="text-xs text-stone-500 font-medium">resolved requests</span>
              </div>
            </div>

            {/* Card 2: Pending */}
            <div 
              onClick={() => handleFilterClick("PENDING")}
              className={`bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-amber-500 transition-all duration-300 ease-in-out hover:-translate-y-1.5 hover:shadow-md cursor-pointer select-none ${
                activeFilter === "PENDING" ? "ring-2 ring-brand-gold-active scale-[1.02] bg-brand-cream/10 z-10" : ""
              }`}
            >
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">PENDING</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-amber-500">
                  {pendingCount}
                </span>
                <span className="text-xs text-stone-500 font-medium">open investigations</span>
              </div>
            </div>

            {/* Card 3: High Urgency */}
            <div 
              onClick={() => handleFilterClick("HIGH")}
              className={`bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-red-500 transition-all duration-300 ease-in-out hover:-translate-y-1.5 hover:shadow-md cursor-pointer select-none ${
                activeFilter === "HIGH" ? "ring-2 ring-brand-gold-active scale-[1.02] bg-brand-cream/10 z-10" : ""
              }`}
            >
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">HIGH</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-red-500">
                  {highUrgencyCount}
                </span>
                <span className="text-xs text-stone-500 font-medium">priority cases</span>
              </div>
            </div>

            {/* Card 4: Medium Urgency */}
            <div 
              onClick={() => handleFilterClick("MEDIUM")}
              className={`bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-orange-500 transition-all duration-300 ease-in-out hover:-translate-y-1.5 hover:shadow-md cursor-pointer select-none ${
                activeFilter === "MEDIUM" ? "ring-2 ring-brand-gold-active scale-[1.02] bg-brand-cream/10 z-10" : ""
              }`}
            >
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">MED</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-orange-500">
                  {medUrgencyCount}
                </span>
                <span className="text-xs text-stone-500 font-medium">medium priority</span>
              </div>
            </div>

            {/* Card 5: Low Urgency */}
            <div 
              onClick={() => handleFilterClick("LOW")}
              className={`bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border-l-4 border-l-teal-500 transition-all duration-300 ease-in-out hover:-translate-y-1.5 hover:shadow-md cursor-pointer select-none ${
                activeFilter === "LOW" ? "ring-2 ring-brand-gold-active scale-[1.02] bg-brand-cream/10 z-10" : ""
              }`}
            >
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">LOW</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-teal-600">
                  {lowUrgencyCount}
                </span>
                <span className="text-xs text-stone-500 font-medium">low priority</span>
              </div>
            </div>
          </section>

          {/* Ticket Logs Table */}
          <main className="flex-1 bg-white border border-brand-cream rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-brand-cream flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-stone-50 bg-stone-50/50">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-brand-maroon">Submitted Ticket Log</span>
                <span className="text-[10px] text-stone-400">Click a row to inspect its backend payload package</span>
              </div>

              {/* Filters and Sort controls */}
              <div className="flex items-center gap-2">
                {/* Sort Direction Toggle */}
                <button
                  onClick={() => setSortOrder(prev => prev === "newest" ? "oldest" : "newest")}
                  title={`Sort by: ${sortOrder === "newest" ? "Newest First" : "Oldest First"}`}
                  className="flex items-center justify-center w-7 h-7 rounded-lg border border-brand-cream bg-white text-stone-600 hover:bg-stone-50 active:scale-95 transition-all cursor-pointer shadow-sm"
                >
                  <i className={`fa-solid fa-arrow-down transition-transform duration-300 ${sortOrder === "oldest" ? "rotate-180" : ""}`}></i>
                </button>

                <div className="h-4 w-[1px] bg-brand-cream"></div>

                {/* Department Filter */}
                {departments.length <= 4 ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSelectedDept("")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                        selectedDept === ""
                          ? "bg-brand-maroon text-white shadow-sm border border-brand-maroon"
                          : "bg-white text-stone-500 border border-brand-cream hover:bg-stone-50"
                      }`}
                    >
                      All
                    </button>
                    {departments.map(dept => (
                      <button
                        key={dept}
                        onClick={() => setSelectedDept(prev => prev === dept ? "" : dept)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          selectedDept === dept
                            ? "bg-brand-maroon text-white shadow-sm border border-brand-maroon"
                            : "bg-white text-stone-500 border border-brand-cream hover:bg-stone-50"
                        }`}
                      >
                        {dept}
                      </button>
                    ))}
                  </div>
                ) : (
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-brand-cream bg-white text-stone-600 outline-none hover:bg-stone-50 transition-all cursor-pointer shadow-sm"
                  >
                    <option value="">All Departments</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-brand-cream text-[10px] uppercase text-stone-400 font-bold bg-stone-50/50">
                    <th className="p-4 w-[100px]">ID</th>
                    <th className="p-4 w-[160px]">Department</th>
                    <th className="p-4">Issue Type</th>
                    <th className="p-4 w-[200px]">Submitted Date</th>
                    <th className="p-4 w-[120px]">Urgency</th>
                    <th className="p-4 w-[130px]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-cream">
                  {filteredAndSortedTickets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-stone-500">
                        <div className="flex flex-col items-center justify-center gap-2 py-6">
                          <i className="fa-solid fa-folder-open text-3xl text-stone-300"></i>
                          <p className="font-semibold text-xs text-stone-500">No tickets match these filters</p>
                          <p className="text-[10px] text-stone-400">Try adjusting your category or department filters</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredAndSortedTickets.map(ticket => {
                      // Urgency styling
                      const urgencyClass = 
                        ticket.urgency === "High" 
                          ? "text-red-500 bg-red-50 border-red-200" 
                          : ticket.urgency === "Medium"
                          ? "text-amber-500 bg-amber-50 border-amber-200"
                          : "text-emerald-500 bg-emerald-50 border-emerald-200";

                      // Status styling
                      const statusClass = 
                        ticket.status === "RESOLVED"
                          ? "text-emerald-600 border-emerald-500 bg-emerald-50"
                          : ticket.status === "CANCELLED"
                          ? "text-stone-500 border-stone-400 bg-stone-100"
                          : ticket.status === "PENDING"
                          ? "text-amber-600 border-amber-500 bg-amber-50"
                          : "text-red-500 border-red-500 bg-red-50";

                      return (
                        <tr 
                          key={ticket.id}
                          onClick={() => handleRowClick(ticket)}
                          className="hover:bg-brand-cream/40 transition-colors cursor-pointer text-xs text-stone-700 font-medium"
                        >
                          <td className="p-4 font-mono text-stone-400">#{ticket.id}</td>
                          <td className="p-4 text-stone-800">{ticket.department}</td>
                          <td className="p-4 font-semibold text-brand-maroon">{ticket.issueType}</td>
                          <td className="p-4 text-stone-500">{ticket.dateSubmitted}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${urgencyClass}`}>
                              {ticket.urgency}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider ${statusClass}`}>
                              {ticket.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </main>
        </div>
      </div>      {/* Ticket Detailed Info Modal Overlay */}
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
                onClick={closeInspectorModal}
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
                          Ticket #{selectedTicket.id}
                        </span>
                        {selectedTicket.urgency && (
                          <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                            selectedTicket.urgency === "High"
                              ? "bg-red-50 text-red-700 border-red-100"
                              : selectedTicket.urgency === "Medium"
                              ? "bg-amber-50 text-amber-700 border-amber-100"
                              : "bg-green-50 text-green-700 border-green-100"
                          }`}>
                            {selectedTicket.urgency} Priority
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
                        Submitted: {selectedTicket.dateSubmitted || "Just now"}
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
                    Are you sure you want to cancel ticket <span className="font-mono text-brand-maroon">#{selectedTicket.id}</span> — &quot;<span className="text-brand-maroon">{selectedTicket.payload?.IssueType || selectedTicket.issueType}</span>&quot;? This cannot be undone.
                  </>
                ) : (
                  <>
                    Are you sure you want to mark ticket <span className="font-mono text-brand-maroon">#{selectedTicket.id}</span> — &quot;<span className="text-emerald-700">{selectedTicket.payload?.IssueType || selectedTicket.issueType}</span>&quot; as resolved?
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
