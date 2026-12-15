import { fail, json, limited, sessionFrom } from "@/lib/app/http";
import { saveDraft } from "@/lib/app/service";
import type { AppValues, StepId } from "@/lib/app/types";

export async function POST(req: Request) {
  const rl = limited("save", req, 60); if (rl) return rl;
  let appId: string | undefined;
  try {
    const b = (await req.json()) as { session: string; values: AppValues; lastStep: StepId; revision: number; clientId?: string };
    const s = sessionFrom(b.session); appId = s.applicationId;
    return json(await saveDraft(s, b.values, b.lastStep, Number(b.revision) || 0, String(b.clientId ?? "").slice(0, 64)));
  } catch (e) { return fail(e, appId); }
}
