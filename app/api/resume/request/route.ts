import { fail, json, limited } from "@/lib/app/http";
import { requestResume } from "@/lib/app/service";

export async function POST(req: Request) {
  const rl = limited("resume", req, 5); if (rl) return rl;
  try {
    const { email } = (await req.json()) as { email?: string };
    if (email && /^\S+@\S+\.\S+$/.test(email)) await requestResume(email).catch(() => undefined);
    // Same answer whether or not the email exists.
    return json({ message: "If we found an application for that email, we've sent you a link." });
  } catch (e) { return fail(e); }
}
