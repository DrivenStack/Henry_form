import { env } from "../env";
import { redactToken } from "./redact";

export const GHL_BASE = "https://services.leadconnectorhq.com";
const VERSION = "2021-07-28";

export class GhlError extends Error {
  constructor(
    public status: number,
    message: string,
    public path: string,
  ) {
    super(`GHL ${status} on ${path}: ${message}`);
    this.name = "GhlError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface GhlRequest {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  query?: Record<string, string | undefined>;
  json?: unknown;
  form?: FormData;
}

/** Writes are not sent in dry-run mode; they are logged with no body and no token. */
export function isWrite(method: string): boolean {
  return method !== "GET";
}

/**
 * Single choke point for every GHL HTTP call.
 * Retries 429/5xx with exponential backoff (max 4 attempts, honors Retry-After).
 * Never logs bodies or the token.
 */
export async function ghlFetch<T = unknown>(req: GhlRequest): Promise<T> {
  const token = env.token;
  if (!token) throw new GhlError(0, "GHL token is not configured", req.path);

  const url = new URL(GHL_BASE + req.path);
  for (const [k, v] of Object.entries(req.query ?? {})) if (v !== undefined) url.searchParams.set(k, v);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Version: VERSION,
    Accept: "application/json",
  };
  if (req.json !== undefined) headers["Content-Type"] = "application/json";

  let lastStatus = 0;
  let lastMsg = "";
  for (let attempt = 1; attempt <= 4; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method: req.method,
        headers,
        body: req.form ?? (req.json !== undefined ? JSON.stringify(req.json) : undefined),
        cache: "no-store",
      });
    } catch (e) {
      lastStatus = 0;
      lastMsg = redactToken(e instanceof Error ? e.message : "network error");
      if (attempt < 4) {
        await sleep(2 ** attempt * 250);
        continue;
      }
      throw new GhlError(0, lastMsg, req.path);
    }
    console.log(`[ghl] ${req.method} ${req.path} -> ${res.status}`);
    if (res.ok) {
      const text = await res.text();
      return (text ? JSON.parse(text) : {}) as T;
    }
    lastStatus = res.status;
    lastMsg = redactToken((await res.text()).slice(0, 300));
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      const ra = Number(res.headers.get("retry-after"));
      await sleep(ra > 0 ? ra * 1000 : 2 ** attempt * 250);
      continue;
    }
    break;
  }
  throw new GhlError(lastStatus, lastMsg, req.path);
}
