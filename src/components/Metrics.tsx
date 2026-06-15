import React from 'react';

interface MetricsProps {
  resolved: number;
  pending: number;
  highUrgency: number;
}

export default function Metrics({ resolved, pending, highUrgency }: MetricsProps) {
  return (
    <div className="flex gap-3 mt-3">
      {/* Resolved count badge */}
      <div className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border border-emerald-500 bg-emerald-50 text-emerald-500 transition-all">
        <i className="fa-regular fa-circle-check"></i> Resolved: <span>{resolved}</span>
      </div>
      
      {/* Pending count badge */}
      <div className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border border-amber-500 bg-amber-50 text-amber-600 transition-all">
        <i className="fa-regular fa-clock"></i> Pending: <span>{pending}</span>
      </div>
      
      {/* High Urgency count badge */}
      <div className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border border-red-500 bg-red-50 text-brand-maroon transition-all">
        <i className="fa-solid fa-triangle-exclamation"></i> High Urgency: <span>{highUrgency}</span>
      </div>
    </div>
  );
}
