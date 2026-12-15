/** Remove anything that looks like the token from a string before it can be logged or returned. */
export function redactToken(s: string): string {
  const t = process.env.ghl_token || process.env.GHL_TOKEN || "";
  let out = t ? s.split(t).join("[redacted]") : s;
  out = out.replace(/Bearer\s+[A-Za-z0-9._\-]+/g, "Bearer [redacted]");
  return out;
}
