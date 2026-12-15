const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function toFiniteNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Format a numeric value with locale grouping and fixed decimals.
 */
export function formatNumber(value: number | string | null | undefined, decimals: number = 2): string {
  const num = toFiniteNumber(value);
  if (num === null) return "—";
  return num.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format a numeric value with an explicit + or - sign.
 */
export function formatSignedNumber(value: number | string | null | undefined, decimals: number = 2): string {
  const num = toFiniteNumber(value);
  if (num === null) return "—";
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

/**
 * Format a currency value (e.g., $210.50 or -$1.25).
 */
export function formatCurrency(value: number | string | null | undefined, decimals: number = 2, symbol: string = "$"): string {
  const num = toFiniteNumber(value);
  if (num === null) return "—";
  const absFormatted = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return num < 0 ? `-${symbol}${absFormatted}` : `${symbol}${absFormatted}`;
}

/**
 * Format a percentage value with leading + when positive.
 */
export function formatPercent(value: number | string | null | undefined, decimals: number = 2): string {
  const num = toFiniteNumber(value);
  if (num === null) return "—";
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(decimals)}%`;
}

/**
 * Format large numbers concisely (e.g., 42M, 1.5K).
 */
export function formatCompactNumber(value: number | string | null | undefined): string {
  const num = toFiniteNumber(value);
  if (num === null) return "—";
  return new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Format trading volume concisely.
 */
export function formatVolume(value: number | string | null | undefined): string {
  return formatCompactNumber(value);
}

/**
 * Format ISO date or timestamp into YYYY-MM-DD.
 */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}

/**
 * Format ISO date or timestamp into concise human label (e.g., "Dec 4" or "Dec 4, 2026").
 * Uses UTC components to prevent timezone date drift.
 */
export function formatDateShort(value: string | Date | null | undefined, includeYear: boolean = false): string {
  if (!value) return "—";
  const str = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value;
  const d = str instanceof Date ? str : new Date(str);
  if (Number.isNaN(d.getTime())) return "—";
  const month = SHORT_MONTHS[d.getUTCMonth()];
  const day = d.getUTCDate();
  return includeYear ? `${month} ${day}, ${d.getUTCFullYear()}` : `${month} ${day}`;
}
