import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { fillContact, mockState } from "./helpers";

const file = (n: string) => [{ id: n, fileName: n, size: 1, url: "https://x/" + n, uploadedAt: "2026-01-01T00:00:00Z" }];
const values = (email: string) => ({
  firstName: "Api", lastName: "Client", address1: "1 Main", city: "Miami", state: "FL", zip: "33101", phone: "(305) 555-1234", email,
  smsConsent: false, emailConsent: true, marketingConsent: false, fundingType: "Business Funding",
  personalPurposes: [], personalPurposeOther: "", personalTimeline: "", businessAmount: 50000, businessPurposes: ["Payroll"], businessPurposeOther: "", businessTimeline: "As soon as possible",
  exScore: 675, tuScore: 690, eqScore: 705, manualCreditReview: false, manualCreditReason: "", creditAuthorization: true,
  files: { report: file("r.pdf"), photoId: file("a.png"), ssn: file("b.png"), proofAddress: file("c.pdf"), bizBankStatements: file("s.pdf") },
  incomeSource: "", personalProof: [], personalOtherDesc: "", bizName: "Acme", bizAddress1: "2 Biz", bizCity: "Tampa", bizState: "FL", bizZip: "33602",
  entityType: "LLC", industry: "Retail", industryOther: "", bizStart: "2022-01", ownership: 100, monthlyRevenue: 12000, annualRevenue: 144000,
  bizProof: ["Bank statements"], bizOtherDesc: "", bankName: "Chase", bankType: "Major Bank", stmtFirst: "2026-01", stmtLast: "2026-06",
  startupReview: false, startupReason: "", hasDebt: "No", debts: [], authorizationAccepted: true, signatureName: "Api Client", signatureAdopted: true,
});

test("double submit writes once; webhook secret, once-per-application and force", async ({ request }) => {
  const email = `api${Date.now()}@example.com`;
  const v = values(email);
  const start = await (await request.post("/api/application/start", { data: { values: v } })).json();
  expect(start.session).toBeTruthy();
  const post = () => request.post("/api/application/submit", { data: { session: start.session, values: v } });
  const [a, b] = await Promise.all([post(), post()]);
  expect(a.status()).toBe(200); expect(b.status()).toBe(200);
  expect((await post()).status()).toBe(200);

  let s = await (await request.get("/api/mock-state")).json();
  const c = s.contacts.find((x: { email: string }) => x.email === email);
  expect(c.notes).toHaveLength(1);
  expect(s.opps.filter((o: { contactId: string }) => o.contactId === c.id)).toHaveLength(1);
  expect(c.fields["YFF Application PDF"]).toBeUndefined(); // file fields are set by GHL on upload, not written directly

  // webhook auth
  expect((await request.post("/api/ghl/screening", { data: { contact_id: c.id } })).status()).toBe(401);
  expect((await request.post("/api/ghl/screening", { data: { contact_id: c.id }, headers: { "x-yff-secret": "wrong" } })).status()).toBe(401);
  // not verified yet: skipped
  const ok = { "x-yff-secret": "test-secret" };
  expect(await (await request.post("/api/ghl/screening", { data: { contact_id: c.id }, headers: ok })).json()).toMatchObject({ skipped: true });
  // team marks the report verified (mock write through the app's own GHL layer is not exposed; use force instead)
  const forced = await (await request.post("/api/ghl/screening?force=true", { data: { contact_id: c.id }, headers: ok })).json();
  expect(forced.skipped).toBe(false);
  s = await (await request.get("/api/mock-state")).json();
  const c2 = s.contacts.find((x: { email: string }) => x.email === email);
  expect(c2.fields["YFF Route CDFI"]).toBe("CDFI review");
  expect(c2.fields["YFF Route MCA"]).toBe("May qualify");
  expect(c2.fields["YFF Send Referral"]).toBe("No");
  expect(c2.tags).toEqual(expect.arrayContaining(["yff screened", "yff route cdfi", "yff route mca"]));
  expect(c2.fields["YFF Review Summary"]).toMatch(/Not an approval/);
  // once per application: second (non-forced) call does nothing
  expect(await (await request.post("/api/ghl/screening", { data: { contact_id: c.id }, headers: ok })).json()).toMatchObject({ skipped: true });
});

test("submit rejects incomplete applications with a step to jump to", async ({ request }) => {
  const v = { ...values(`inc${Date.now()}@example.com`), signatureName: "" };
  const start = await (await request.post("/api/application/start", { data: { values: v } })).json();
  const r = await request.post("/api/application/submit", { data: { session: start.session, values: v } });
  expect(r.status()).toBe(422);
  expect((await r.json()).step).toBe("review");
});

test("uploads: rejects wrong type by content", async ({ request }) => {
  const v = values(`up${Date.now()}@example.com`);
  const start = await (await request.post("/api/application/start", { data: { values: v } })).json();
  const bad = await request.post("/api/application/upload", { multipart: { session: start.session, category: "report", file: { name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf at all") } } });
  expect(bad.status()).toBe(422);
  const noSession = await request.post("/api/application/upload", { multipart: { session: "nope", category: "report", file: { name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") } } });
  expect(noSession.status()).toBe(401);
  const heicBytes = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic"), Buffer.alloc(16)]);
  const heic = await request.post("/api/application/upload", { multipart: { session: start.session, category: "report", file: { name: "shot.heic", mimeType: "image/heic", buffer: heicBytes } } });
  expect(heic.status()).toBe(200);
  const heicStatement = await request.post("/api/application/upload", { multipart: { session: start.session, category: "bizBankStatements", file: { name: "s.heic", mimeType: "image/heic", buffer: heicBytes } } });
  expect(heicStatement.status()).toBe(422);
});

test("leave mid step and resume on same device; resume link on a fresh browser", async ({ page, browser, request }) => {
  const email = `res${Date.now()}@example.com`;
  await page.goto("/apply");
  await fillContact(page, email);
  await page.getByRole("button", { name: "Continue to My Application" }).click();
  await expect(page.getByRole("heading", { name: "Funding Request", exact: true })).toBeVisible();
  await page.getByText("Personal Funding", { exact: true }).click();
  await page.getByLabel("How much personal capital are you seeking?").fill("12345");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  await page.goto("/apply");
  await expect(page.getByRole("heading", { name: "Continue where you left off?" })).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Funding Request", exact: true })).toBeVisible();
  await expect(page.getByLabel("How much personal capital are you seeking?")).toHaveValue("12,345");

  // other device: ask for a link; unknown email gives the same message
  expect((await (await request.post("/api/resume/request", { data: { email: "nobody@example.com" } })).json()).message).toMatch(/If we found/);
  await request.post("/api/resume/request", { data: { email } });
  const s = await mockState(page);
  const c = s.contacts.find((x: { email: string }) => x.email === email);
  expect(c.tags).toContain("yff resume link requested");
  const link: string = c.fields["YFF Resume Link"];
  expect(link).toMatch(/\/apply\/r\//);

  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await p2.goto(link.replace(/^https?:\/\/[^/]+/, ""));
  await expect(p2.getByRole("heading", { name: "Funding Request", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(p2.getByLabel("How much personal capital are you seeking?")).toHaveValue("12,345");
  await ctx.close();
});

test("invalid and expired resume tokens", async ({ page }) => {
  await page.goto("/apply/r/not-a-token");
  await expect(page.getByRole("heading", { name: /expired or isn't valid/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Get a New Link" })).toBeVisible();

  const body = Buffer.from(JSON.stringify({ k: "resume", c: "c_x", a: "a_x", e: Date.now() - 1000 })).toString("base64url");
  const sig = createHmac("sha256", "test-resume-secret").update(body).digest("base64url");
  const r = await page.request.post("/api/resume/load", { data: { token: `${body}.${sig}` } });
  expect(r.status()).toBe(410);
});

test("own lost save response never causes a false conflict; another device does", async ({ request }) => {
  const v = values(`cf${Date.now()}@example.com`);
  const start = await (await request.post("/api/application/start", { data: { values: v } })).json();
  const save = (revision: number, clientId: string) => request.post("/api/application/save", { data: { session: start.session, values: v, lastStep: "funding", revision, clientId } });
  expect((await save(start.revision, "dev-A")).status()).toBe(200);
  expect((await save(start.revision, "dev-A")).status()).toBe(200); // stale revision, same device: accepted
  const other = await save(start.revision, "dev-B"); // stale revision, different device: real conflict
  expect(other.status()).toBe(409);
  expect((await other.json()).conflict).toBe(true);
});
