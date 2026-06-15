import { TrackedTicket } from './initialTickets';

/**
 * Normalizes a ticket ID by stripping out '#' and 'TK-' prefixes (case-insensitive)
 * and trimming whitespace.
 */
export const normalizeTicketId = (id: any): string => {
  if (id === null || id === undefined) return "";
  const str = String(id).trim();
  return str.replace(/#/g, "").replace(/TK-/gi, "").trim().toLowerCase();
};

/**
 * Deduplicates a list of tickets, keeping only the best version of each unique ticket ID.
 * It prioritizes: RESOLVED > CANCELLED > ESCALATED > PENDING, then having a payload,
 * and then the latest timestamp (createdAt/resolvedAt/time).
 */
export const deduplicateTickets = (tickets: any[]): any[] => {
  if (!Array.isArray(tickets)) return [];
  
  const groups: Record<string, any[]> = {};
  
  tickets.forEach(t => {
    if (!t) return;
    const normId = normalizeTicketId(t.id || t.payload?.TicketID);
    if (!normId) return;
    if (!groups[normId]) {
      groups[normId] = [];
    }
    groups[normId].push(t);
  });
  
  const uniqueById: any[] = [];
  
  Object.keys(groups).forEach(normId => {
    const list = groups[normId];
    if (list.length === 1) {
      uniqueById.push(list[0]);
      return;
    }
    
    // Sort the duplicates to find the "best" one
    list.sort((a, b) => {
      const statusWeight = { RESOLVED: 4, CANCELLED: 3, ESCALATED: 2, PENDING: 1 };
      const weightA = statusWeight[a.status as keyof typeof statusWeight] || 0;
      const weightB = statusWeight[b.status as keyof typeof statusWeight] || 0;
      
      if (weightA !== weightB) {
        return weightB - weightA; // Descending weight
      }
      
      // If same status, check if resolvedAt is present
      if (a.resolvedAt && !b.resolvedAt) return -1;
      if (!a.resolvedAt && b.resolvedAt) return 1;
      
      // Check payload completeness
      const hasPayloadA = a.payload ? 1 : 0;
      const hasPayloadB = b.payload ? 1 : 0;
      if (hasPayloadA !== hasPayloadB) {
        return hasPayloadB - hasPayloadA;
      }
      
      // Keep the one with the latest timestamp/createdAt
      const timeA = new Date(a.createdAt || a.resolvedAt || a.time || 0).getTime();
      const timeB = new Date(b.createdAt || b.resolvedAt || b.time || 0).getTime();
      if (!isNaN(timeA) && !isNaN(timeB)) {
        return timeB - timeA;
      }
      return 0;
    });
    
    uniqueById.push(list[0]);
  });

  // Filter out similar-detail duplicates created within 5 seconds of each other
  const result: any[] = [];
  uniqueById.forEach(t => {
    const normId = normalizeTicketId(t.id || t.payload?.TicketID);
    
    const isDup = result.some(u => {
      const sameDept = u.department === t.department;
      const sameTitle = (u.title || "").toLowerCase().trim() === (t.title || "").toLowerCase().trim();
      
      // Check timestamps
      const timeU = new Date(u.createdAt || u.resolvedAt || u.time || 0).getTime();
      const timeT = new Date(t.createdAt || t.resolvedAt || t.time || 0).getTime();
      
      if (isNaN(timeU) || isNaN(timeT)) return false;
      const timeDiff = Math.abs(timeU - timeT);
      
      return sameDept && sameTitle && (timeDiff < 5000); // 5 seconds
    });

    if (!isDup) {
      result.push(t);
    }
  });
  
  // Sort the final list to preserve original order
  const firstAppearance: Record<string, number> = {};
  tickets.forEach((t, idx) => {
    if (!t) return;
    const normId = normalizeTicketId(t.id || t.payload?.TicketID);
    if (normId && firstAppearance[normId] === undefined) {
      firstAppearance[normId] = idx;
    }
  });
  
  result.sort((a, b) => {
    const normA = normalizeTicketId(a.id || a.payload?.TicketID);
    const normB = normalizeTicketId(b.id || b.payload?.TicketID);
    return (firstAppearance[normA] || 0) - (firstAppearance[normB] || 0);
  });
  
  return result;
};
