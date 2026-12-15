import { mockStore } from "@/lib/ghl/api";
import { env } from "@/lib/env";
import { fieldIds } from "@/lib/ghl/service";

/** Test-only inspector. Exists only when GHL_MODE=mock. */
export async function GET() {
  if (env.mode !== "mock") return new Response("Not found", { status: 404 });
  const s = mockStore();
  await fieldIds();
  const names = new Map(s.fields.map((f) => [f.id, f.name]));
  return Response.json({
    contacts: [...s.contacts.values()].map((c) => ({
      id: c.id, email: c.email, tags: c.tags, notes: c.notes,
      fields: Object.fromEntries((c.customFields ?? []).map((x) => [names.get(x.id) ?? x.id, x.value])),
    })),
    opps: [...s.opps.values()],
  });
}
