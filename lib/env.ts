import "server-only";

/** Server-only configuration. The GHL token is read from the existing `ghl_token` variable. */
export type GhlMode = "live" | "mock" | "dry-run";

export const env = {
  get token(): string {
    return process.env.ghl_token || process.env.GHL_TOKEN || "";
  },
  get locationId(): string {
    return process.env.GHL_LOCATION_ID || "";
  },
  get mode(): GhlMode {
    const m = (process.env.GHL_MODE || "live").toLowerCase();
    return m === "mock" || m === "dry-run" ? m : "live";
  },
  get webhookSecret(): string {
    return process.env.GHL_WEBHOOK_SECRET || "";
  },
  get resumeSecret(): string {
    return process.env.RESUME_TOKEN_SECRET || "";
  },
  get siteUrl(): string {
    return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  },
};
