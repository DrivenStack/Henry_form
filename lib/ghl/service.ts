import "server-only";
import { getGhl, type GhlContact, type CustomFieldWrite } from "./api";
import { FIELD_BY_NAME, FIELDS, keyOf, PIPELINES, STAGES } from "./fields";

const TTL = 10 * 60 * 1000;
const cache: { map?: Map<string, string>; rev?: Map<string, string>; at: number; pipes?: Awaited<ReturnType<ReturnType<typeof getGhl>["listPipelines"]>>; pat: number } = { at: 0, pat: 0 };

/** name -> custom field id, resolved by field key at runtime (cached 10 minutes). */
export async function fieldIds(): Promise<Map<string, string>> {
  if (cache.map && Date.now() - cache.at < TTL) return cache.map;
  const list = await getGhl().listCustomFields();
  const byKey = new Map(list.map((f) => [f.fieldKey.replace(/^contact\./, ""), f.id]));
  const map = new Map<string, string>();
  for (const d of FIELDS) {
    const id = byKey.get(keyOf(d.name).replace(/^contact\./, ""));
    if (id) map.set(d.name, id);
  }
  cache.map = map;
  cache.rev = new Map([...map].map(([n, id]) => [id, n]));
  cache.at = Date.now();
  return map;
}
export function resetFieldCache() { cache.at = 0; cache.pat = 0; }

export async function toCustomFields(values: Record<string, unknown>): Promise<CustomFieldWrite[]> {
  const ids = await fieldIds();
  const out: CustomFieldWrite[] = [];
  for (const [name, v] of Object.entries(values)) {
    if (v === undefined) continue;
    const id = ids.get(name);
    if (!id) throw new Error(`Custom field "${name}" does not exist in GHL. Run npm run ghl:setup.`);
    out.push({ id, field_value: v });
  }
  return out;
}

/** Read a contact's custom fields as name -> value. */
export async function readFields(c: GhlContact): Promise<Record<string, unknown>> {
  await fieldIds();
  const out: Record<string, unknown> = {};
  for (const cf of c.customFields ?? []) {
    const n = cache.rev?.get(cf.id);
    if (n) out[n] = cf.value;
  }
  return out;
}

export async function setFields(contactId: string, values: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  await getGhl().updateContact(contactId, { ...extra, customFields: await toCustomFields(values) });
}

const FALLBACK_PIPELINE = process.env.GHL_FALLBACK_PIPELINE || "YFF Funding Applications";

async function resolvePipeline(kind: "personal" | "business", stageName: string) {
  if (!cache.pipes || Date.now() - cache.pat > TTL) { cache.pipes = await getGhl().listPipelines(); cache.pat = Date.now(); }
  const name = PIPELINES[kind];
  // Prefer the dedicated pipeline; otherwise use the single shared pipeline.
  const p = cache.pipes.find((x) => x.name === name) ?? cache.pipes.find((x) => x.name === FALLBACK_PIPELINE);
  if (!p) throw new Error(`GHL pipeline "${name}" was not found. Create it (see docs/GHL_SETUP.md).`);
  const s = p.stages.find((x) => x.name === stageName);
  if (!s) throw new Error(`GHL stage "${stageName}" was not found in pipeline "${p.name}".`);
  return { pipelineId: p.id, stageId: s.id };
}

/** Create or move the opportunity or opportunities for a funding type. Both = two, unless both map to one shared pipeline (then one combined). */
export async function moveOpportunities(contactId: string, person: string, type: string, stage: string, personalAmount?: number, businessAmount?: number) {
  const ghl = getGhl();
  const wantP = type === "Personal Funding" || type === "Both", wantB = type === "Business Funding" || type === "Both";
  const P = wantP ? await resolvePipeline("personal", stage) : null;
  const B = wantB ? await resolvePipeline("business", stage) : null;
  const put = (x: { pipelineId: string; stageId: string }, name: string, value?: number) =>
    ghl.upsertOpportunity({ pipelineId: x.pipelineId, contactId, name, status: "open", pipelineStageId: x.stageId, monetaryValue: value });
  if (P && B && P.pipelineId === B.pipelineId) { await put(P, `${person} – Personal and Business`, (personalAmount ?? 0) + (businessAmount ?? 0)); return; }
  if (P) await put(P, `${person} – Personal`, personalAmount);
  if (B) await put(B, `${person} – Business`, businessAmount);
}
export { STAGES };
export { FIELD_BY_NAME };
