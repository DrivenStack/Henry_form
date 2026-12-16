import "server-only";
import { randomUUID } from "node:crypto";
import { env } from "../env";
import { ghlFetch } from "./client";
import { FIELDS, keyOf, PIPELINES, STAGES, type FieldDef } from "./fields";

export interface CustomFieldWrite { id: string; field_value: unknown }
export interface GhlContact {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  tags?: string[];
  customFields?: { id: string; value?: unknown }[];
  [k: string]: unknown;
}
export interface GhlCustomField { id: string; name: string; fieldKey: string; dataType: string }
export interface GhlPipeline { id: string; name: string; stages: { id: string; name: string }[] }
export interface UploadFile { name: string; type: string; bytes: Uint8Array }
export interface OpportunityInput {
  pipelineId: string; contactId: string; name: string; status: "open"; pipelineStageId: string; monetaryValue?: number;
}

export interface GhlApi {
  upsertContact(body: Record<string, unknown>): Promise<GhlContact>;
  getContact(id: string): Promise<GhlContact>;
  updateContact(id: string, body: Record<string, unknown>): Promise<void>;
  findContactByEmail(email: string): Promise<GhlContact | null>;
  addTags(id: string, tags: string[]): Promise<void>;
  removeTags(id: string, tags: string[]): Promise<void>;
  addNote(id: string, body: string): Promise<void>;
  listCustomFields(): Promise<GhlCustomField[]>;
  createCustomField(def: FieldDef): Promise<GhlCustomField>;
  updateFieldOptions(id: string, def: FieldDef): Promise<void>;
  listCustomValues(): Promise<{ name: string; value: string }[]>;
  uploadFile(contactId: string, fieldId: string, file: UploadFile): Promise<{ url: string }>;
  listPipelines(): Promise<GhlPipeline[]>;
  upsertOpportunity(o: OpportunityInput): Promise<{ id: string }>;
}

const loc = () => env.locationId;

class LiveGhl implements GhlApi {
  async upsertContact(body: Record<string, unknown>) {
    const r = await ghlFetch<{ contact: GhlContact }>({ method: "POST", path: "/contacts/upsert", json: { ...body, locationId: loc() } });
    return r.contact;
  }
  async getContact(id: string) {
    return (await ghlFetch<{ contact: GhlContact }>({ method: "GET", path: `/contacts/${id}` })).contact;
  }
  async updateContact(id: string, body: Record<string, unknown>) {
    await ghlFetch({ method: "PUT", path: `/contacts/${id}`, json: body });
  }
  async findContactByEmail(email: string) {
    try {
      const r = await ghlFetch<{ contact?: GhlContact }>({ method: "GET", path: "/contacts/search/duplicate", query: { locationId: loc(), email } });
      return r.contact ?? null;
    } catch {
      return null;
    }
  }
  async addTags(id: string, tags: string[]) { await ghlFetch({ method: "POST", path: `/contacts/${id}/tags`, json: { tags } }); }
  async removeTags(id: string, tags: string[]) { await ghlFetch({ method: "DELETE", path: `/contacts/${id}/tags`, json: { tags } }); }
  async addNote(id: string, body: string) { await ghlFetch({ method: "POST", path: `/contacts/${id}/notes`, json: { body } }); }
  async listCustomFields() {
    const r = await ghlFetch<{ customFields: GhlCustomField[] }>({ method: "GET", path: `/locations/${loc()}/customFields` });
    return r.customFields ?? [];
  }
  async createCustomField(def: FieldDef) {
    const body: Record<string, unknown> = { name: def.name, dataType: def.dataType, model: "contact" };
    if (def.options) body.options = [...def.options];
    if (def.dataType === "FILE_UPLOAD") {
      body.acceptedFormat = def.acceptedFormats?.split(",");
      body.maxNumberOfFiles = def.maxFileLimit ?? 1;
    }
    const r = await ghlFetch<{ customField: GhlCustomField }>({ method: "POST", path: `/locations/${loc()}/customFields`, json: body });
    return r.customField;
  }
  async updateFieldOptions(id: string, def: FieldDef) {
    await ghlFetch({ method: "PUT", path: `/locations/${loc()}/customFields/${id}`, json: { name: def.name, options: [...(def.options ?? [])] } });
  }
  async listCustomValues() {
    const r = await ghlFetch<{ customValues: { name: string; value: string }[] }>({ method: "GET", path: `/locations/${loc()}/customValues` });
    return r.customValues ?? [];
  }
  async uploadFile(contactId: string, fieldId: string, file: UploadFile) {
    const form = new FormData();
    const bytes = new Uint8Array(file.bytes);
    form.append(`${fieldId}_${randomUUID()}`, new Blob([bytes], { type: file.type }), file.name);
    const r = await ghlFetch<Record<string, unknown>>({
      method: "POST", path: "/forms/upload-custom-files", query: { contactId, locationId: loc() }, form,
    });
    return { url: findUrl(r) ?? "" };
  }
  async listPipelines() {
    const r = await ghlFetch<{ pipelines: GhlPipeline[] }>({ method: "GET", path: "/opportunities/pipelines", query: { locationId: loc() } });
    return r.pipelines ?? [];
  }
  async upsertOpportunity(o: OpportunityInput) {
    const r = await ghlFetch<{ opportunity: { id: string } }>({ method: "POST", path: "/opportunities/upsert", json: { ...o, locationId: loc() } });
    return r.opportunity;
  }
}

/** Upload response shape varies; pull the first http URL out of it. */
function findUrl(v: unknown): string | undefined {
  if (typeof v === "string") return /^https?:\/\//.test(v) ? v : undefined;
  if (v && typeof v === "object") for (const x of Object.values(v)) { const u = findUrl(x); if (u) return u; }
  return undefined;
}

// ---------------- in-memory fake (GHL_MODE=mock) ----------------
interface MockStore {
  contacts: Map<string, GhlContact & { notes: string[] }>;
  fields: GhlCustomField[];
  values: { name: string; value: string }[];
  opps: Map<string, OpportunityInput & { id: string }>;
  pipelines: GhlPipeline[];
}
const g = globalThis as unknown as { __mockGhl?: MockStore };

export function mockStore(): MockStore {
  if (!g.__mockGhl) {
    const stages: string[] = Object.values(STAGES).concat(["Report Needs Correction", "Henry Review", "Submitted to Funding Partner", "Funded", "Closed Not Funded"] as never[]);
    g.__mockGhl = {
      contacts: new Map(), opps: new Map(), values: [],
      fields: FIELDS.map((d) => ({ id: "f_" + randomUUID().slice(0, 8), name: d.name, fieldKey: keyOf(d.name), dataType: d.dataType })),
      pipelines: Object.values(PIPELINES).map((n) => ({ id: "p_" + n.replace(/\W+/g, "_"), name: n, stages: stages.map((s) => ({ id: `${n}:${s}`, name: s })) })),
    };
  }
  return g.__mockGhl;
}

class MockGhl implements GhlApi {
  private s = mockStore();
  private mergeFields(c: GhlContact, w?: CustomFieldWrite[]) {
    const cur = new Map((c.customFields ?? []).map((x) => [x.id, x.value]));
    for (const x of w ?? []) cur.set(x.id, x.field_value);
    c.customFields = [...cur].map(([id, value]) => ({ id, value }));
  }
  async upsertContact(body: Record<string, unknown>) {
    const email = String(body.email ?? "").toLowerCase();
    let c = [...this.s.contacts.values()].find((x) => x.email?.toLowerCase() === email);
    if (!c) { c = { id: "c_" + randomUUID().slice(0, 8), tags: [], notes: [], customFields: [] }; this.s.contacts.set(c.id, c); }
    const { customFields, ...rest } = body as { customFields?: CustomFieldWrite[] } & Record<string, unknown>;
    Object.assign(c, rest); this.mergeFields(c, customFields);
    return c;
  }
  async getContact(id: string) {
    const c = this.s.contacts.get(id); if (!c) throw new Error("mock: contact not found"); return c;
  }
  async updateContact(id: string, body: Record<string, unknown>) {
    const c = await this.getContact(id);
    const { customFields, ...rest } = body as { customFields?: CustomFieldWrite[] } & Record<string, unknown>;
    Object.assign(c, rest); this.mergeFields(c, customFields);
  }
  async findContactByEmail(email: string) {
    return [...this.s.contacts.values()].find((x) => x.email?.toLowerCase() === email.toLowerCase()) ?? null;
  }
  async addTags(id: string, tags: string[]) { const c = await this.getContact(id); c.tags = [...new Set([...(c.tags ?? []), ...tags])]; }
  async removeTags(id: string, tags: string[]) { const c = await this.getContact(id); c.tags = (c.tags ?? []).filter((t) => !tags.includes(t)); }
  async addNote(id: string, body: string) { (await this.getContact(id) as { notes: string[] }).notes.push(body); }
  async listCustomFields() { return this.s.fields; }
  async createCustomField(def: FieldDef) {
    const f = { id: "f_" + randomUUID().slice(0, 8), name: def.name, fieldKey: keyOf(def.name), dataType: def.dataType };
    this.s.fields.push(f); return f;
  }
  async updateFieldOptions() { /* mock fields do not store options */ }
  async listCustomValues() { return this.s.values; }
  async uploadFile(_c: string, _f: string, file: UploadFile) { return { url: `https://mock.files.local/${randomUUID()}/${encodeURIComponent(file.name)}` }; }
  async listPipelines() { return this.s.pipelines; }
  async upsertOpportunity(o: OpportunityInput) {
    const ex = [...this.s.opps.values()].find((x) => x.contactId === o.contactId && x.pipelineId === o.pipelineId);
    const id = ex?.id ?? "o_" + randomUUID().slice(0, 8);
    this.s.opps.set(id, { ...o, id }); return { id };
  }
}

// ---------------- dry-run: reads are live, writes are logged ----------------
class DryRunGhl implements GhlApi {
  private live = new LiveGhl();
  private log(what: string) { console.log(`[ghl dry-run] would ${what}`); }
  async upsertContact(b: Record<string, unknown>) {
    this.log(`upsert contact (${Object.keys(b).length} keys, ${(b.customFields as unknown[] | undefined)?.length ?? 0} custom fields)`);
    return { id: "dry-run-contact", email: String(b.email ?? "") };
  }
  getContact(id: string) { return id === "dry-run-contact" ? Promise.resolve({ id }) : this.live.getContact(id); }
  async updateContact(id: string, b: Record<string, unknown>) { this.log(`update contact ${id} (${(b.customFields as unknown[] | undefined)?.length ?? 0} custom fields)`); }
  findContactByEmail(e: string) { return this.live.findContactByEmail(e); }
  async addTags(id: string, t: string[]) { this.log(`add tags [${t.join(", ")}] to ${id}`); }
  async removeTags(id: string, t: string[]) { this.log(`remove tags [${t.join(", ")}] from ${id}`); }
  async addNote(id: string) { this.log(`add note to ${id}`); }
  listCustomFields() { return this.live.listCustomFields(); }
  async createCustomField(d: FieldDef) { this.log(`create custom field "${d.name}" (${d.dataType})`); return { id: "dry-run", name: d.name, fieldKey: keyOf(d.name), dataType: d.dataType }; }
  async updateFieldOptions(id: string, d: FieldDef) { this.log(`update options of "${d.name}" (${id})`); }
  listCustomValues() { return this.live.listCustomValues(); }
  async uploadFile(c: string, f: string, file: UploadFile) { this.log(`upload "${file.name}" (${file.bytes.length} bytes) for ${c}`); return { url: "https://dry-run.invalid/" + encodeURIComponent(file.name) }; }
  listPipelines() { return this.live.listPipelines(); }
  async upsertOpportunity(o: OpportunityInput) { this.log(`upsert opportunity "${o.name}" at stage ${o.pipelineStageId}`); return { id: "dry-run-opp" }; }
}

export function getGhl(): GhlApi {
  switch (env.mode) {
    case "mock": return new MockGhl();
    case "dry-run": return new DryRunGhl();
    default: return new LiveGhl();
  }
}
