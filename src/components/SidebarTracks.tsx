import React, { useState, useEffect } from 'react';
import { formatRelativeTime } from '@/utils/dateUtils';

import { TrackedTicket } from '@/utils/initialTickets';

export type { TrackedTicket };


interface SidebarTracksProps {
  tickets: TrackedTicket[];
  onViewTicket: (ticket: TrackedTicket) => void;
}

export default function SidebarTracks({ tickets, onViewTicket }: SidebarTracksProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTick(t => t + 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <aside className="w-[320px] flex flex-col gap-4 h-full overflow-y-auto pr-1">
      {/* Tracks & Updates Section */}
      <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
        <span className="text-xs font-bold text-brand-maroon">Tracks & Updates</span>
        <span className="text-[10px] text-stone-400 mt-[-8px]">{tickets.length} submitted requests</span>
        
        <div className="flex flex-col gap-2">
          {tickets.map(ticket => {
            const badgeClass = 
              ticket.status === 'ESCALATED' 
                ? 'border-red-500 bg-red-50 text-red-500' 
                : ticket.status === 'RESOLVED' 
                ? 'border-emerald-500 bg-emerald-50 text-emerald-500' 
                : ticket.status === 'CANCELLED'
                ? 'border-stone-400 bg-stone-100 text-stone-500'
                : 'border-amber-500 bg-amber-50 text-amber-500';
                
            return (
              <div 
                key={ticket.id} 
                className="border border-brand-cream rounded-lg p-2.5 flex flex-col gap-1.5 hover:bg-brand-cream hover:border-stone-400 transition-all cursor-pointer"
                onClick={() => onViewTicket(ticket)}
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-stone-400 font-semibold">
                    {ticket.id.startsWith('#') ? ticket.id : `#${ticket.id}`} · {ticket.department}
                  </span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase ${badgeClass}`}>
                    {ticket.status}
                  </span>
                </div>
                <span className="text-xs font-semibold text-brand-maroon truncate block">{ticket.title}</span>
                <span className="text-[9px] text-stone-400">{formatRelativeTime(ticket.createdAt || ticket.time)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* University Notices Section */}
      <div className="bg-white border border-brand-cream rounded-2xl p-4 flex flex-col gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
        <span className="text-xs font-bold text-brand-maroon">University Notices</span>
        
        <div className="flex flex-col gap-2">
          {/* Notice 1 */}
          <div className="flex gap-3 py-2 border-b border-dashed border-brand-cream last:border-b-0">
            <div className="w-7 h-7 rounded-full flex justify-center items-center flex-shrink-0 bg-amber-50 text-amber-500">
              <i className="fa-solid fa-wifi text-xs"></i>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-stone-700 leading-tight">
                Network Advisory: Main campus Wi-Fi signal is degraded.
              </span>
              <span className="text-[9px] text-stone-400">1h ago</span>
            </div>
          </div>

          {/* Notice 2 */}
          <div className="flex gap-3 py-2 border-b border-dashed border-brand-cream last:border-b-0">
            <div className="w-7 h-7 rounded-full flex justify-center items-center flex-shrink-0 bg-blue-50 text-blue-500">
              <i className="fa-solid fa-bullhorn text-xs"></i>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-stone-700 leading-tight">
                Deadline for Student ID validation extended to June 30.
              </span>
              <span className="text-[9px] text-stone-400">3h ago</span>
            </div>
          </div>

          {/* Notice 3 */}
          <div className="flex gap-3 py-2 border-b border-dashed border-brand-cream last:border-b-0">
            <div className="w-7 h-7 rounded-full flex justify-center items-center flex-shrink-0 bg-amber-50 text-amber-500">
              <i className="fa-solid fa-print text-xs"></i>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-stone-700 leading-tight">
                Library printers on Floor 2 are offline for maintenance.
              </span>
              <span className="text-[9px] text-stone-400">5h ago</span>
            </div>
          </div>

          {/* Notice 4 */}
          <div className="flex gap-3 py-2 border-b border-dashed border-brand-cream last:border-b-0">
            <div className="w-7 h-7 rounded-full flex justify-center items-center flex-shrink-0 bg-blue-50 text-blue-500">
              <i className="fa-solid fa-bullhorn text-xs"></i>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-stone-700 leading-tight">
                Enrollment for AY 2026-2027 opens July 1. Prepare your clearance.
              </span>
              <span className="text-[9px] text-stone-400">1d ago</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
