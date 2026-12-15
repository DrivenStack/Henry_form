import { fail, json } from "@/lib/app/http";
import { runScreening } from "@/lib/app/service";
import { safeEqual } from "@/lib/app/session";
import { env } from "@/lib/env";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const given = req.headers.get("x-yff-secret") ?? url.searchParams.get("secret") ?? "";
  if (!env.webhookSecret || !safeEqual(given, env.webhookSecret)) return json({ error: "Unauthorized" }, 401);
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const id = String(body.contact_id ?? body.contactId ?? body.id ?? "");
    if (!id) return json({ error: "contact_id is required" }, 400);
    const force = url.searchParams.get("force") === "true" || body.force === true || body.force === "true";
    return json(await runScreening(id, force));
  } catch (e) { return fail(e); }
}
