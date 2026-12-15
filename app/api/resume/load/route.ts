import { fail, json, limited } from "@/lib/app/http";
import { loadDraft } from "@/lib/app/service";
import { signToken, verifyToken, DAY } from "@/lib/app/session";

export async function POST(req: Request) {
  const rl = limited("resume", req, 20); if (rl) return rl;
  try {
    const { token } = (await req.json()) as { token?: string };
    const v = verifyToken(String(token ?? ""), "resume");
    if (v === "expired") return json({ error: "expired" }, 410);
    if (!v) return json({ error: "invalid" }, 400);
    const st = await loadDraft(v.contactId);
    if (st.submitted) return json({ submitted: true });
    if (!st.draft || st.draft.applicationId !== v.applicationId) return json({ error: "invalid" }, 400);
    return json({ draft: st.draft, session: signToken("session", v.contactId, v.applicationId, 30 * DAY) });
  } catch (e) { return fail(e); }
}
