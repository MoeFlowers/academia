/** Dates are local calendar days as YYYY-MM-DD strings. */

export function today(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

export function recordActivity(activity: string[], day: string): string[] {
  return activity.includes(day) ? activity : [...activity, day].sort();
}

/** Consecutive study days ending today, or yesterday if today has no study yet. */
export function currentStreak(activity: string[], day: string): number {
  const days = new Set(activity);
  let cursor = days.has(day) ? day : addDays(day, -1);
  let count = 0;
  while (days.has(cursor)) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}
