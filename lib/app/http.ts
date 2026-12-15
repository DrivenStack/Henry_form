import "server-only";
import { NextResponse } from "next/server";
import { AppError } from "./service";
import { GhlError } from "../ghl/client";
import { redactToken } from "../ghl/redact";
import { verifyToken } from "./session";
import { allow } from "./ratelimit";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function fail(e: unknown, appId?: string) {
  if (e instanceof AppError) return json({ error: e.message, ...e.extra }, e.status);
  // Log the failure with the application id only (no personal data, no token).
  const why = e instanceof GhlError ? `GHL status ${e.status} on ${e.path}` : e instanceof Error ? redactToken(e.message).slice(0, 200) : "error";
  console.error(`[app] request failed${appId ? ` application=${appId}` : ""}: ${why}`);
  return json({ error: "We couldn't complete that. Your answers are saved. Please try again in a few minutes." }, 500);
}

export function limited(bucket: string, req: Request, limit: number) {
  return allow(bucket, req, limit) ? null : json({ error: "Too many requests. Please wait a moment and try again." }, 429);
}

export function sessionFrom(token: unknown) {
  const v = verifyToken(String(token ?? ""), "session");
  if (!v || v === "expired") throw new AppError(401, "Your session has expired. Please resume your application with your email.", { sessionExpired: true });
  return v;
}
