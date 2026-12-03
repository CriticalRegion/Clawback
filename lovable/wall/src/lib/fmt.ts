export const eur = (cents: number) => `€${(cents / 100).toFixed(2)}`;
/** Whole euros for big totals (€72). */
export const eurWhole = (cents: number) => `€${Math.round(cents / 100)}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "date not stated";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
/** "40,99" or "40.99" -> 4099; null when not a positive amount up to €1000. */
export function parseEuro(s: string): number | null {
  const t = s.trim().replace(/[€\s]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const c = Math.round(parseFloat(t) * 100);
  return c > 0 && c <= 100000 ? c : null;
}
export const euroInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
export const secs = (ms: number) => (ms / 1000).toFixed(1);
export const OPERATOR_NAME: Record<string, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };
/** planKey looks like "FI:dna:huoleton-plus-5g-400m". */
export const operatorOf = (planKey: string) => OPERATOR_NAME[planKey.split(":")[1] ?? ""] ?? "your operator";
