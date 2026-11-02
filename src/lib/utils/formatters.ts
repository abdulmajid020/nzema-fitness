// Shared utility functions for formatting currency, dates, and subscription statuses.

// Format a number into Ghana Cedi currency string (e.g. "GH₵ 150.00")
export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount) || 0;
  return `GH₵ ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Format date string into a user-friendly display (e.g. "12 Oct 2026")
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '—';
  // Parse YYYY-MM-DD cleanly without timezone offset shifts
  const [year, month, day] = dateString.split('T')[0].split('-').map(Number);
  if (!year || !month || !day) return dateString;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Calculate the difference in calendar days between today and the target date string (YYYY-MM-DD).
// Returns:
//   > 0 : Days remaining in future
//   0   : Expires today
//   < 0 : Expired N days ago
export function getDaysRemaining(endDateString: string | null | undefined): number {
  if (!endDateString) return -999;
  const [year, month, day] = endDateString.split('T')[0].split('-').map(Number);
  if (!year || !month || !day) return -999;

  const targetDate = new Date(year, month - 1, day);
  targetDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffMs = targetDate.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

// Add days to a YYYY-MM-DD date string and return the new YYYY-MM-DD string cleanly without timezone drift.
export function addDaysToDate(baseDateString: string, days: number): string {
  let date: Date;
  if (baseDateString) {
    const [year, month, day] = baseDateString.split('T')[0].split('-').map(Number);
    date = new Date(year, month - 1, day);
  } else {
    date = new Date();
  }
  date.setDate(date.getDate() + days);

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Returns today's date formatted as YYYY-MM-DD in local time.
export function getTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
