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

export async function pipelineIds(kind: "personal" | "business", stageName: string) {
  if (!cache.pipes || Date.now() - cache.pat > TTL) { cache.pipes = await getGhl().listPipelines(); cache.pat = Date.now(); }
  const name = PIPELINES[kind];
  const p = cache.pipes.find((x) => x.name === name);
  if (!p) throw new Error(`GHL pipeline "${name}" was not found. Create it (see docs/GHL_SETUP.md).`);
  const s = p.stages.find((x) => x.name === stageName);
  if (!s) throw new Error(`GHL stage "${stageName}" was not found in pipeline "${name}".`);
  return { pipelineId: p.id, stageId: s.id };
}

export async function moveOpportunity(kind: "personal" | "business", contactId: string, name: string, stage: string, amount?: number) {
  const { pipelineId, stageId } = await pipelineIds(kind, stage);
  await getGhl().upsertOpportunity({ pipelineId, contactId, name, status: "open", pipelineStageId: stageId, monetaryValue: amount });
}
export { STAGES };
export { FIELD_BY_NAME };
