import { fail, json, limited, sessionFrom } from "@/lib/app/http";
import { startApplication } from "@/lib/app/service";
import type { AppValues } from "@/lib/app/types";

export async function POST(req: Request) {
  const rl = limited("save", req, 60); if (rl) return rl;
  try {
    const body = (await req.json()) as { values: AppValues; session?: string };
    const existing = body.session ? sessionFrom(body.session) : undefined;
    return json(await startApplication(body.values, existing));
  } catch (e) { return fail(e); }
}
