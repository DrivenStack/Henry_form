import { clientIp } from "@/lib/app/ratelimit";
import { fail, json, limited, sessionFrom } from "@/lib/app/http";
import { submitApplication } from "@/lib/app/service";
import type { AppValues } from "@/lib/app/types";

export async function POST(req: Request) {
  const rl = limited("submit", req, 10); if (rl) return rl;
  let appId: string | undefined;
  try {
    const b = (await req.json()) as { session: string; values: AppValues };
    const s = sessionFrom(b.session); appId = s.applicationId;
    const r = await submitApplication(s, b.values, { ip: clientIp(req), userAgent: req.headers.get("user-agent") ?? "unknown" });
    return json({ ok: true, ...r });
  } catch (e) { return fail(e, appId); }
}
