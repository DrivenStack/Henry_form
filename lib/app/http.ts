import "server-only";
import { NextResponse } from "next/server";
import { AppError } from "./service";
import { verifyToken } from "./session";
import { allow } from "./ratelimit";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function fail(e: unknown, appId?: string) {
  if (e instanceof AppError) return json({ error: e.message, ...e.extra }, e.status);
  // Log the failure with the application id only (no personal data, no token).
  console.error(`[app] request failed${appId ? ` application=${appId}` : ""}: ${e instanceof Error ? e.name : "error"}`);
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
