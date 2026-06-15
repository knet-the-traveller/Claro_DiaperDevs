"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { TrackedTicket, initialSharedTickets } from "@/utils/initialTickets";
import { deduplicateTickets } from "@/utils/ticketUtils";

interface TicketContextType {
  tickets: TrackedTicket[];
  setTickets: React.Dispatch<React.SetStateAction<TrackedTicket[]>>;
}

const TicketContext = createContext<TicketContextType | undefined>(undefined);

export function TicketProvider({ children }: { children: React.ReactNode }) {
  const [tickets, setTicketsState] = useState<TrackedTicket[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load initial tickets from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("claro_tickets");
      let parsed: TrackedTicket[] = [];
      if (saved) {
        try {
          parsed = JSON.parse(saved);
        } catch (e) {
          console.error("Failed to parse claro_tickets in TicketContext:", e);
          parsed = [...initialSharedTickets];
        }
      } else {
        parsed = [...initialSharedTickets];
        localStorage.setItem("claro_tickets", JSON.stringify(parsed));
      }

      // Cleanup operations
      // 1. Remove any existing GCash tickets from the loaded list to clean it up for the user
      parsed = parsed.filter((t: any) => t.title !== "GCash Tuition Payment Verification");
      // 2. Remove placeholder tickets with the hardcoded time "June 12, 2026, 05:46 AM"
      parsed = parsed.filter((t: any) => 
        !(t.time === "Just now" && !t.createdAt) && 
        t.time !== "June 12, 2026, 05:46 AM" && 
        t.createdAt !== "June 12, 2026, 05:46 AM" &&
        t.dateSubmitted !== "June 12, 2026, 05:46 AM" &&
        t.payload?.time !== "June 12, 2026, 05:46 AM"
      );

      // Safeguard: make sure seed tickets exist
      const hasSeed = parsed.some((t: any) => t.isSeed);
      if (!hasSeed) {
        const seedTickets = initialSharedTickets.filter((t: any) => t.isSeed);
        const existingIds = new Set(parsed.map((t: any) => t.id));
        const uniqueSeeds = seedTickets.filter((t: any) => !existingIds.has(t.id));
        parsed = [...parsed, ...uniqueSeeds];
      }

      const deduplicated = deduplicateTickets(parsed);
      setTicketsState(deduplicated);
      localStorage.setItem("claro_tickets", JSON.stringify(deduplicated));
      setIsHydrated(true);
    }
  }, []);

  // Sync state changes back to localStorage
  const setTickets: React.Dispatch<React.SetStateAction<TrackedTicket[]>> = (value) => {
    setTicketsState((prev) => {
      const nextTickets = typeof value === "function" ? value(prev) : value;
      const deduplicated = deduplicateTickets(nextTickets);
      if (typeof window !== "undefined") {
        localStorage.setItem("claro_tickets", JSON.stringify(deduplicated));
      }
      return deduplicated;
    });
  };

  // Listen for storage changes from other tabs/windows
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "claro_tickets" && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          const deduplicated = deduplicateTickets(parsed);
          setTicketsState(deduplicated);
        } catch (err) {
          console.error("Failed to parse storage update in TicketContext:", err);
        }
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  return (
    <TicketContext.Provider value={{ tickets, setTickets }}>
      {isHydrated ? children : <div className="min-h-screen bg-brand-cream" />}
    </TicketContext.Provider>
  );
}

export function useTickets() {
  const context = useContext(TicketContext);
  if (context === undefined) {
    throw new Error("useTickets must be used within a TicketProvider");
  }
  return context;
}
