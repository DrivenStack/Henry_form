import "server-only";
import { randomUUID } from "node:crypto";
import { LEGAL } from "../../content/legal";
import { LEGACY_BANK_TYPES } from "../../content/options";
import { env } from "../env";
import { getGhl } from "../ghl/api";
import { STAGES, TAGS } from "../ghl/fields";
import { moveOpportunities, readFields, setFields } from "../ghl/service";
import { settingsFromCustomValues, screen } from "../screening/engine";
import { answerFields, consentFields, documentsIndex, noteSummary, standardFields } from "./mapper";
import { buildApplicationPdf } from "./pdf";
import { pruneValues, stepsFor, wantsBusiness, wantsPersonal } from "./pathway";
import { docsComplete, stepSchema, validateAll, type StepError } from "./schema";
import { DAY, signToken } from "./session";
import { emptyValues, type AppValues, type Draft, type StepId } from "./types";

export class AppError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) { super(message); }
}

const locks = new Map<string, Promise<unknown>>();
async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(key) ?? Promise.resolve();
  const run = prev.catch(() => undefined).then(fn);
  locks.set(key, run);
  try { return await run; } finally { if (locks.get(key) === run) locks.delete(key); }
}

function parseDraft(raw: unknown): Draft | null {
  try {
    const d = JSON.parse(String(raw)) as Draft;
    d.values = { ...emptyValues(), ...d.values, files: { ...(d.values?.files ?? {}) } };
    d.values.bankType = LEGACY_BANK_TYPES[d.values.bankType] ?? d.values.bankType;
    return d;
  } catch { return null; }
}

export async function loadDraft(contactId: string) {
  const c = await getGhl().getContact(contactId);
  const f = await readFields(c);
  const status = f["YFF Application Status"];
  return { contact: c, fields: f, draft: parseDraft(f["YFF Draft JSON"]), submitted: status === "Submitted" };
}

async function opps(contactId: string, v: AppValues, stage: string) {
  await moveOpportunities(contactId, `${v.firstName} ${v.lastName}`, v.fundingType, stage, v.personalAmount, v.businessAmount);
}

/** Step 1 Continue: create or update the contact and start the draft. */
export async function startApplication(values: AppValues, existing?: { contactId: string; applicationId: string }) {
  const parsed = stepSchema("contact", values).safeParse(values);
  if (!parsed.success) throw new AppError(422, "Please check your contact details.", { errors: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  const ghl = getGhl();
  const now = new Date().toISOString();
  const applicationId = existing?.applicationId ?? randomUUID();

  if (existing) {
    const st = await loadDraft(existing.contactId);
    if (st.submitted) throw new AppError(409, "This application has already been submitted.", { submitted: true });
  }
  const contact = existing
    ? { id: existing.contactId }
    : await ghl.upsertContact({ ...standardFields(values), source: "Funding application", tags: [TAGS.started] });
  const contactId = contact.id;
  const draft: Draft = { applicationId, revision: 1, lastStep: "contact", values, status: "Started" };
  if (existing) {
    const prev = (await loadDraft(contactId)).draft;
    if (prev) { draft.revision = prev.revision + 1; draft.values = { ...prev.values, ...values, files: prev.values.files }; draft.lastStep = prev.lastStep; }
  }
  await setFields(contactId, {
    ...consentFields(values, now), "YFF Application ID": applicationId, "YFF Application Status": "Started",
    "YFF Draft JSON": JSON.stringify(draft), "YFF Last Step": draft.lastStep,
  }, standardFields(values));
  await ghl.addTags(contactId, [TAGS.started]);
  return { contactId, applicationId, revision: draft.revision, session: signToken("session", contactId, applicationId, 30 * DAY) };
}

/** Autosave. Newer server revision wins. */
export async function saveDraft(ctx: { contactId: string; applicationId: string }, values: AppValues, lastStep: StepId, baseRevision: number, clientId = "") {
  return withLock(ctx.applicationId, async () => {
    const st = await loadDraft(ctx.contactId);
    if (st.submitted) throw new AppError(409, "This application has already been submitted.", { submitted: true });
    const cur = st.draft;
    if (cur && cur.applicationId !== ctx.applicationId) throw new AppError(409, "This application was replaced by a newer one.", { superseded: true });
    if (cur && baseRevision < cur.revision && !(clientId && cur.clientId === clientId)) throw new AppError(409, "This application was updated in another window.", { conflict: true, draft: cur });
    const revision = (cur?.revision ?? 0) + 1;
    // The authorization time is recorded by the server the first time the box is seen checked, never trusted from the browser.
    values = { ...values, creditAuthorizedAt: values.creditAuthorization ? cur?.values.creditAuthorizedAt || new Date().toISOString() : "" };
    const draft: Draft = { applicationId: ctx.applicationId, revision, lastStep, values, status: "Started", clientId };
    const prevType = cur?.values.fundingType ?? "";
    await setFields(ctx.contactId, {
      "YFF Draft JSON": JSON.stringify(draft), "YFF Last Step": lastStep, "YFF Documents Index": documentsIndex(pruneValues(values)) || undefined,
    });
    if (values.fundingType && values.fundingType !== prevType) {
      // Side effects must never fail the autosave (the draft is already stored); submit repeats them and fails loudly.
      try {
        await setFields(ctx.contactId, { "YFF Funding Type": values.fundingType });
        const g = getGhl();
        await g.removeTags(ctx.contactId, [TAGS.personal, TAGS.business]);
        await g.addTags(ctx.contactId, [...(wantsPersonal(values) ? [TAGS.personal] : []), ...(wantsBusiness(values) ? [TAGS.business] : [])]);
        await opps(ctx.contactId, values, STAGES.started);
      } catch (e) { console.error(`[app] post-save step failed application=${ctx.applicationId}: ${e instanceof Error ? e.message.slice(0, 160) : "error"}`); }
    }
    return { revision };
  });
}

export async function submitApplication(ctx: { contactId: string; applicationId: string }, input: AppValues, meta: { ip: string; userAgent: string }) {
  return withLock(ctx.applicationId, async () => {
    const st = await loadDraft(ctx.contactId);
    if (st.fields["YFF Application ID"] && st.fields["YFF Application ID"] !== ctx.applicationId) throw new AppError(409, "This application was replaced by a newer one.");
    if (st.submitted) return { alreadySubmitted: true as const };

    const v = pruneValues({ ...emptyValues(), ...input, files: input.files ?? {}, creditAuthorizedAt: st.draft?.values.creditAuthorizedAt || new Date().toISOString() });
    const check = validateAll(v);
    if (!check.ok) throw new AppError(422, "Please complete the highlighted fields.", { errors: check.errors satisfies StepError[], step: check.errors[0].step });

    const now = new Date().toISOString();
    const audit = { signedAt: now, ip: meta.ip, userAgent: meta.userAgent, applicationId: ctx.applicationId, authorization: LEGAL.authorization, signatureAck: LEGAL.signatureAck, version: LEGAL.version };
    const ghl = getGhl();

    // contact + every answer for the pathway
    await setFields(ctx.contactId, {
      ...answerFields(v), ...consentFields(v, st.fields["YFF Consent Timestamp"] ? String(st.fields["YFF Consent Timestamp"]) : now),
      "YFF Documents Index": documentsIndex(v) || undefined,
      "YFF Review Authorization": ["I authorize"], "YFF Signature Name": v.signatureName.trim(), "YFF Signature Adopted": ["I adopt"], "YFF Signed At": now,
      "YFF Signature Audit": [
        `Application ID: ${ctx.applicationId}`, `Signed at: ${now}`, `IP: ${meta.ip}`, `User agent: ${meta.userAgent}`, `Text version: ${LEGAL.version}`,
        `Authorization text: ${LEGAL.authorization}`, `Signature text: ${LEGAL.signatureAck}`,
      ].join("\n"),
    }, standardFields(v));

    // summary PDF
    const pdf = await buildApplicationPdf(v, audit);
    const ids = await (await import("../ghl/service")).fieldIds();
    const pdfField = ids.get("YFF Application PDF");
    if (pdfField) await ghl.uploadFile(ctx.contactId, pdfField, { name: `application-${ctx.applicationId}.pdf`, type: "application/pdf", bytes: pdf });


    const complete = docsComplete(v);
    await ghl.removeTags(ctx.contactId, [TAGS.docsComplete, TAGS.docsPending, TAGS.personal, TAGS.business]);
    await ghl.addTags(ctx.contactId, [
      TAGS.submitted, complete ? TAGS.docsComplete : TAGS.docsPending,
      ...(wantsPersonal(v) ? [TAGS.personal] : []), ...(wantsBusiness(v) ? [TAGS.business] : []),
      ...(v.manualCreditReview ? [TAGS.manualCredit] : []), ...(v.startupReview ? [TAGS.startup] : []),
    ]);
    await opps(ctx.contactId, v, STAGES.pendingVerification);
    await ghl.addNote(ctx.contactId, noteSummary(v, ctx.applicationId));
    // Mark as submitted only after everything else succeeded, so a failed attempt can be retried safely.
    await setFields(ctx.contactId, {
      "YFF Application Status": "Submitted", "YFF Submitted At": now, "YFF Report Status": "Pending",
      "YFF Draft JSON": JSON.stringify({ applicationId: ctx.applicationId, revision: (st.draft?.revision ?? 0) + 1, lastStep: "review", values: v, status: "Submitted" } satisfies Draft),
      "YFF Last Step": "review",
    });
    return { alreadySubmitted: false as const };
  });
}

export async function requestResume(email: string) {
  const ghl = getGhl();
  const c = await ghl.findContactByEmail(email.trim().toLowerCase());
  if (!c) return;
  const st = await loadDraft(c.id);
  const appId = String(st.fields["YFF Application ID"] ?? "");
  if (!appId || st.submitted) return;
  const token = signToken("resume", c.id, appId, 7 * DAY);
  await setFields(c.id, { "YFF Resume Link": `${env.siteUrl}/apply/r/${token}` });
  await ghl.removeTags(c.id, [TAGS.resume]);
  await ghl.addTags(c.id, [TAGS.resume]);
}

export async function runScreening(contactId: string, force: boolean) {
  const ghl = getGhl();
  const c = await ghl.getContact(contactId);
  const f = await readFields(c);
  const appId = String(f["YFF Application ID"] ?? "");
  const tags = (c.tags ?? []).map((t) => t.toLowerCase());
  const marker = `${TAGS.screened}`;
  if (!force && tags.includes(marker) && f["YFF Screened At"] && String(f["YFF Screened At"]).includes(appId)) return { skipped: true };
  if (f["YFF Report Status"] !== "Verified" && !force) return { skipped: true, reason: "report not verified" };

  const settings = settingsFromCustomValues(await ghl.listCustomValues());
  const num = (x: unknown) => (x === undefined || x === null || x === "" ? undefined : Number(x));
  const draft = parseDraft(f["YFF Draft JSON"]);
  const r = screen({
    fundingType: String(f["YFF Funding Type"] ?? ""),
    exScore: f["YFF Experian FICO"], eqScore: f["YFF Equifax FICO"], tuScore: f["YFF TransUnion FICO"],
    manualCreditReview: f["YFF Manual Credit Review"] === "Yes", startupReview: f["YFF Startup Review"] === "Yes",
    monthlyRevenue: num(f["YFF Monthly Revenue"]), businessStartDate: String(f["YFF Business Start Date"] ?? ""),
    bizBankName: String(f["YFF Business Bank Name"] ?? ""), bizBankType: String(f["YFF Business Bank Type"] ?? ""),
    bizBankCorrected: String(f["YFF Bank Corrected Type"] ?? ""),
    hasStatements: !!draft?.values.files.bizBankStatements?.length || String(f["YFF Documents Index"] ?? "").includes("Business bank statements"),
    revenueVerified: String(f["YFF Revenue Verified"] ?? ""), statementsVerified: String(f["YFF Statements Verified"] ?? ""),
    debtDiscrepancy: f["YFF Debt Discrepancy"] === "Yes",
    personalAmount: f["YFF Personal Amount"], businessAmount: f["YFF Business Amount"],
  }, settings);

  const now = new Date().toISOString();
  await setFields(contactId, {
    "YFF Lowest FICO": r.lowestFico === "" ? undefined : r.lowestFico, "YFF Score Band": r.scoreBand, "YFF Bureau Scores": r.bureauScores,
    "YFF Route Personal": r.routePersonal, "YFF Route CDFI": r.routeCdfi, "YFF Route MCA": r.routeMca, "YFF Route Alt Lending": r.routeAlt,
    "YFF Send Referral": r.sendReferral, "YFF Needs Review": r.needsReview, "YFF Review Flags": r.reviewFlags, "YFF Follow Ups": r.followUps,
    "YFF Months in Business": r.monthsInBusiness === "" ? undefined : r.monthsInBusiness, "YFF Bank System Type": r.bankSystemType || undefined,
    "YFF Business Stage": r.businessStage, "YFF Review Summary": r.reviewSummary, "YFF Screened At": `${now} (${appId})`,
  });
  await ghl.removeTags(contactId, [TAGS.routePersonal, TAGS.routeRepair, TAGS.routeCdfi, TAGS.routeMca, TAGS.routeAlt, TAGS.altConfirm, TAGS.needsReview]);
  const add: string[] = [TAGS.screened];
  if (r.routePersonal === "Personal funding review") add.push(TAGS.routePersonal);
  if (r.routePersonal === "Credit repair referral") add.push(TAGS.routeRepair);
  if (r.routeCdfi === "CDFI review") add.push(TAGS.routeCdfi);
  if (r.routeMca === "May qualify") add.push(TAGS.routeMca);
  if (r.routeAlt === "May qualify") add.push(TAGS.routeAlt);
  if (r.routeAlt === "Team confirm") add.push(TAGS.altConfirm);
  if (r.needsReview === "Yes") add.push(TAGS.needsReview);
  await ghl.addTags(contactId, add);

  const stage = tags.includes(TAGS.docsComplete) ? STAGES.ready : STAGES.waiting;
  const name = `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim();
  await moveOpportunities(contactId, name, String(f["YFF Funding Type"] ?? ""), stage, num(f["YFF Personal Amount"]), num(f["YFF Business Amount"]));
  return { skipped: false, routes: { personal: r.routePersonal, cdfi: r.routeCdfi, mca: r.routeMca, alt: r.routeAlt } };
}

export { stepsFor };
