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
