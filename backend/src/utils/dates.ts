/**
 * Return today's date as YYYY-MM-DD in UTC.
 * @returns {string}
 */
export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Subtract calendar days from an ISO date string.
 * @param {string} isoDate
 * @param {number} days
 * @returns {string}
 */
export function subtractDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/**
 * Check if a cached timestamp is still within TTL hours.
 * @param {Date|string|null|undefined} updatedAt
 * @param {number} ttlHours
 * @returns {boolean}
 */
export function isCacheFresh(updatedAt: Date | string | null | undefined, ttlHours: number): boolean {
  if (!updatedAt) return false;
  const ageMs = Date.now() - new Date(updatedAt).getTime();
  return ageMs >= 0 && ageMs < ttlHours * 60 * 60 * 1000;
}

/**
 * Count weekday trading days between two ISO dates inclusive.
 * @param {string} startIso
 * @param {string} endIso
 * @returns {number}
 */
export function countWeekdays(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return 0;
  }
  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) count += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}