import { describe, it, expect } from "vitest";
import { emptyValues, type AppValues } from "../lib/app/types";
import { stepSchema, validateAll, docsComplete } from "../lib/app/schema";
import { pruneValues, stepsFor } from "../lib/app/pathway";
import { monthsCovered, formatPhone, toE164, debtDiscrepancy, debtSummary } from "../lib/app/format";

const file = (n = "a.pdf") => [{ id: n, fileName: n, size: 1, url: "u", uploadedAt: "t" }];
const v = (o: Partial<AppValues> = {}): AppValues => ({ ...emptyValues(), ...o });
const ok = (step: Parameters<typeof stepSchema>[0], x: AppValues) => stepSchema(step, x).safeParse(x).success;

describe("step schemas", () => {
  it("contact", () => {
    const good = v({ firstName: "A", lastName: "B", address1: "1 Main", city: "X", state: "FL", zip: "33101", phone: "(305) 555-1234", email: "a@b.co", emailConsent: true });
    expect(ok("contact", good)).toBe(true);
    expect(ok("contact", { ...good, emailConsent: false })).toBe(false);
    expect(ok("contact", { ...good, zip: "123" })).toBe(false);
    expect(ok("contact", { ...good, phone: "123" })).toBe(false);
    expect(ok("contact", { ...good, smsConsent: false })).toBe(true); // one box sets both
  });
  it("funding", () => {
    expect(ok("funding", v())).toBe(false);
    expect(ok("funding", v({ fundingType: "Personal Funding", personalAmount: 500, personalPurposes: ["Education"], personalTimeline: "As soon as possible" }))).toBe(false);
    expect(ok("funding", v({ fundingType: "Personal Funding", personalAmount: 5000, personalPurposes: ["Education"], personalTimeline: "As soon as possible" }))).toBe(true);
    expect(ok("funding", v({ fundingType: "Personal Funding", personalAmount: 5000, personalPurposes: ["Other"], personalTimeline: "As soon as possible" }))).toBe(false);
  });
  it("credit incl. manual review exception", () => {
    const base = v({ creditAuthorization: true, files: { report: file() }, exScore: 700, tuScore: 710, eqScore: 720 });
    expect(ok("credit", base)).toBe(true);
    expect(ok("credit", { ...base, eqScore: undefined })).toBe(false);
    expect(ok("credit", { ...base, eqScore: 900 })).toBe(false);
    expect(ok("credit", { ...base, eqScore: undefined, manualCreditReview: true, manualCreditReason: "thin file" })).toBe(true);
    expect(ok("credit", { ...base, eqScore: undefined, manualCreditReview: true })).toBe(false);
    const r = stepSchema("credit", { ...base, eqScore: undefined }).safeParse({ ...base, eqScore: undefined });
    expect(JSON.stringify(r)).toMatch(/Equifax/);
  });
  it("identity", () => {
    expect(ok("identity", v())).toBe(false);
    expect(ok("identity", v({ files: { photoId: file(), ssn: file(), proofAddress: file() } }))).toBe(true);
  });
  it("income requires uploads under each ticked proof", () => {
    const x = v({ grossMonthlyIncome: 4000, incomeSource: "Employment", personalProof: ["Pay stubs"] });
    expect(ok("income", x)).toBe(false);
    expect(ok("income", { ...x, files: { payStubs: file() } })).toBe(true);
  });
  const biz = (o: Partial<AppValues> = {}) => v({
    bizName: "Acme", bizAddress1: "1 Main", bizCity: "X", bizState: "FL", bizZip: "33101", entityType: "LLC", industry: "Retail",
    bizStart: "2022-01", ownership: 100, monthlyRevenue: 10000, annualRevenue: 120000, bizProof: ["Bank statements"],
    bankName: "Chase", bankType: "Major Bank", stmtFirst: "2026-01", stmtLast: "2026-06", files: { bizBankStatements: file() }, ...o,
  });
  it("business: statements months, future date, startup exception", () => {
    expect(ok("business", biz())).toBe(true);
    expect(ok("business", biz({ stmtLast: "2026-03" }))).toBe(false); // 3 months
    expect(ok("business", biz({ stmtFirst: "2025-01", stmtLast: "2026-06" }))).toBe(false); // 18 months
    expect(ok("business", biz({ bizStart: "2999-01" }))).toBe(false);
    expect(ok("business", biz({ startupReview: true, startupReason: "new business", bankName: "", bankType: "", stmtFirst: "", stmtLast: "", files: {} }))).toBe(true);
  });
  it("debt", () => {
    expect(ok("debt", v())).toBe(false);
    expect(ok("debt", v({ hasDebt: "No" }))).toBe(true);
    expect(ok("debt", v({ hasDebt: "Yes", totalDebt: 5000, debts: [] }))).toBe(false);
    expect(ok("debt", v({ hasDebt: "Yes", totalDebt: 5000, debts: [{ creditor: "X", type: "Term loan", balance: 5000, payment: 100, freq: "Monthly" }] }))).toBe(true);
  });
  it("review", () => {
    expect(ok("review", v())).toBe(false);
    expect(ok("review", v({ authorizationAccepted: true, signatureName: "Jo Doe", signatureAdopted: true }))).toBe(true);
  });
});

describe("pathway", () => {
  it("steps per pathway", () => {
    expect(stepsFor("Personal Funding")).not.toContain("business");
    expect(stepsFor("Business Funding")).not.toContain("income");
    expect(stepsFor("Both")).toHaveLength(8);
  });
  it("switching pathway drops irrelevant answers", () => {
    const x = biz2();
    const p = pruneValues({ ...x, fundingType: "Personal Funding" });
    expect(p.bizName).toBe(""); expect(p.monthlyRevenue).toBeUndefined(); expect(p.debts).toEqual([]);
    expect(p.files.bizBankStatements).toBeUndefined(); expect(p.personalAmount).toBe(5000);
    const b = pruneValues({ ...x, fundingType: "Business Funding" });
    expect(b.personalAmount).toBeUndefined(); expect(b.files.payStubs).toBeUndefined(); expect(b.bizName).toBe("Acme");
  });
  it("hidden steps never block final validation", () => {
    const x = pruneValues({ ...biz2(), fundingType: "Personal Funding" });
    const r = validateAll(x);
    if (!r.ok) expect(r.errors.every((e) => stepsFor("Personal Funding").includes(e.step))).toBe(true);
  });
  it("docsComplete honors startup exception", () => {
    const x = v({ fundingType: "Business Funding", startupReview: true, bizProof: ["Bank statements"], files: { report: file(), photoId: file(), ssn: file(), proofAddress: file() } });
    expect(docsComplete(x)).toBe(true);
    expect(docsComplete({ ...x, startupReview: false })).toBe(false);
  });
});

function biz2(): AppValues {
  return v({
    fundingType: "Both", personalAmount: 5000, personalPurposes: ["Education"], personalTimeline: "As soon as possible",
    bizName: "Acme", monthlyRevenue: 1, debts: [{ creditor: "X", type: "Term loan", balance: 1, payment: 1, freq: "Monthly" }], hasDebt: "Yes",
    personalProof: ["Pay stubs"], files: { bizBankStatements: file(), payStubs: file() },
  });
}

describe("format helpers", () => {
  it("phone", () => { expect(formatPhone("3055551234")).toBe("(305) 555-1234"); expect(toE164("(305) 555-1234")).toBe("+13055551234"); });
  it("months covered", () => { expect(monthsCovered("2026-01", "2026-12")).toBe(12); expect(monthsCovered("2026-01", "2026-04")).toBe(4); });
  it("debt math", () => {
    expect(debtSummary([{ balance: 1000, payment: 10, freq: "Daily" }, { balance: 500, payment: 100, freq: "Monthly" }])).toEqual({ balance: 1500, monthly: 317 });
    expect(debtDiscrepancy(1000, [{ balance: 900 }])).toBe(true);
    expect(debtDiscrepancy(1000, [{ balance: 980 }])).toBe(false);
  });
});

import { statementRangeError, currentYm } from "../lib/app/format";
describe("statement calendar", () => {
  const at = (iso: string) => new Date(iso + "T12:00:00Z");
  it("allows a range spanning two years and the current month", () => {
    expect(statementRangeError("2026-12", "2027-03", at("2027-03-15"))).toBeNull(); // Dec 2026 through Mar 2027
    expect(statementRangeError("2026-01", "2026-12", at("2026-12-16"))).toBeNull(); // December of the current year
  });
  it("rolls over to future years without code changes", () => {
    for (const y of [2027, 2028, 2029, 2030, 2041]) {
      expect(currentYm(at(`${y}-06-10`))).toBe(`${y}-06`);
      expect(statementRangeError(`${y}-03`, `${y}-06`, at(`${y}-06-10`))).toBeNull();
    }
  });
  it("blocks future months and bad ranges with clear messages", () => {
    expect(statementRangeError("2026-09", "2027-01", at("2026-12-16"))).toMatch(/hasn't happened yet/);
    expect(statementRangeError("2026-10", "2026-12", at("2026-12-16"))).toMatch(/at least 4/);
    expect(statementRangeError("2025-11", "2026-12", at("2026-12-16"))).toMatch(/no more than 12/);
    expect(statementRangeError("2026-06", "2026-03", at("2026-12-16"))).toMatch(/same as or after/);
    expect(statementRangeError("", "", at("2026-12-16"))).toMatch(/Choose the first and last/);
  });
});
