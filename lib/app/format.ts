export function formatPhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length < 4) return d.length ? `(${d}` : "";
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
export function toE164(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  return "+1" + d;
}
export const isValidUsPhone = (raw: string) => {
  const d = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d);
};
export const money = (n: number | undefined | null) => (n === undefined || n === null || isNaN(n) ? "" : "$" + Math.round(n).toLocaleString("en-US"));

/** Months covered by two YYYY-MM values, inclusive. */
export function monthsCovered(first: string, last: string): number | null {
  const a = /^(\d{4})-(\d{2})$/.exec(first), b = /^(\d{4})-(\d{2})$/.exec(last);
  if (!a || !b) return null;
  return (Number(b[1]) - Number(a[1])) * 12 + Number(b[2]) - Number(a[2]) + 1;
}
export const FREQ_FACTOR: Record<string, number> = { Daily: 21.67, Weekly: 4.33, "Every 2 weeks": 2.17, Monthly: 1 };
export function debtSummary(debts: { balance?: number; payment?: number; freq: string }[]) {
  const balance = debts.reduce((s, d) => s + (d.balance || 0), 0);
  const monthly = debts.reduce((s, d) => s + (d.payment || 0) * (FREQ_FACTOR[d.freq] ?? 0), 0);
  return { balance, monthly: Math.round(monthly) };
}
export const debtDiscrepancy = (total: number | undefined, debts: { balance?: number }[]) => {
  const sum = debts.reduce((s, d) => s + (d.balance || 0), 0);
  if (!total) return sum > 0;
  return Math.abs(total - sum) / total > 0.05;
};

/** Current month as "YYYY-MM", computed from the clock every call (never hard-coded). Leaves a 14 hour margin so a client's local month is never rejected by a server in another time zone. */
export function currentYm(now: Date = new Date()): string {
  const d = new Date(now.getTime() + 14 * 3600_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Plain-language problem with a statement range, or null when it is valid (4 to 12 consecutive months, not in the future). */
export function statementRangeError(first: string, last: string, now: Date = new Date()): string | null {
  const n = monthsCovered(first, last);
  if (n === null) return "Choose the first and last month your statements cover.";
  if (last > currentYm(now) || first > currentYm(now)) return "Statements cannot cover a month that hasn't happened yet.";
  if (n < 1) return "The last month must be the same as or after the first month.";
  if (n < 4) return `Your statements cover ${n} month${n === 1 ? "" : "s"}. Please provide at least 4 consecutive months.`;
  if (n > 12) return `Your statements cover ${n} months. Please select no more than 12 consecutive months.`;
  return null;
}
