import "server-only";
const hits = new Map<string, { n: number; reset: number }>();

/** Simple in-memory fixed-window limiter (per server instance). Returns true when the request is allowed. */
export function allow(bucket: string, req: Request, limit: number, windowMs = 60_000): boolean {
  if (process.env.RATE_LIMIT_OFF === "true") return true;
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return true; }
  h.n++;
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  return h.n <= limit;
}
export const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
