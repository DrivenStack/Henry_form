import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env";

export type TokenKind = "session" | "resume";
interface Payload { k: TokenKind; c: string; a: string; e: number }

function secret(): string {
  const s = env.resumeSecret;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("RESUME_TOKEN_SECRET is not set");
  return "dev-only-secret-do-not-use-in-production";
}
const b64 = (b: Buffer) => b.toString("base64url");

export function signToken(kind: TokenKind, contactId: string, applicationId: string, ttlMs: number): string {
  const body = b64(Buffer.from(JSON.stringify({ k: kind, c: contactId, a: applicationId, e: Date.now() + ttlMs } satisfies Payload)));
  return `${body}.${b64(createHmac("sha256", secret()).update(body).digest())}`;
}

export function verifyToken(token: string, kind: TokenKind): { contactId: string; applicationId: string } | "expired" | null {
  const [body, sig] = String(token ?? "").split(".");
  if (!body || !sig) return null;
  const good = createHmac("sha256", secret()).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== good.length || !timingSafeEqual(given, good)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    if (p.k !== kind) return null;
    if (p.e < Date.now()) return "expired";
    return { contactId: p.c, applicationId: p.a };
  } catch { return null; }
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const DAY = 86_400_000;
