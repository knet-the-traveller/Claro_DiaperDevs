/**
 * Formats a date or date-string to a full, absolute human-readable format.
 * Matches style: "June 14, 2026, 03:22 PM"
 */
export function formatAbsoluteDate(dateInput: Date | string | number): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) {
    // Return the original string if it is a pre-existing static mock text
    return String(dateInput);
  }

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const month = months[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12; // Hour '0' becomes '12'

  const hoursStr = hours < 10 ? "0" + hours : String(hours);
  const minutesStr = minutes < 10 ? "0" + minutes : String(minutes);

  return `${month} ${day}, ${year}, ${hoursStr}:${minutesStr} ${ampm}`;
}

/**
 * Formats a date or date-string to a relative time string.
 * Matches style: "Just now", "5 minutes ago", "1 hour ago", "Yesterday"
 * Falls back to absolute format for anything older than 2 days.
 */
export function formatRelativeTime(dateInput: Date | string | number): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) {
    // Return original string if it is static text
    return String(dateInput);
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  // If date is in the future or under 30 seconds ago
  if (diffMs < 30 * 1000) {
    return "Just now";
  }

  const diffMins = Math.floor(diffMs / (60 * 1000));
  if (diffMins < 60) {
    return diffMins === 1 ? "1 minute ago" : `${diffMins} minutes ago`;
  }

  const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
  if (diffHours < 24) {
    return diffHours === 1 ? "1 hour ago" : `${diffHours} hours ago`;
  }

  // Check if yesterday
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  // Fallback to absolute format
  return formatAbsoluteDate(date);
}
