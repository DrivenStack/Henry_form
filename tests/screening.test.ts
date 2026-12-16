import { describe, it, expect } from "vitest";
import { screen, DEFAULT_SETTINGS, type ScreeningInput } from "../lib/screening/engine";

const base = { today: "2026-12-15", hasStatements: true, revenueVerified: "Yes", statementsVerified: "Yes" };
const sc = (n: number[]) => ({ exScore: n[0], eqScore: n[1], tuScore: n[2] });
const biz = { monthlyRevenue: 12000, businessStartDate: "2023-01-01", bizBankName: "Chase", bizBankType: "Major Bank" };
const run = (i: Partial<ScreeningInput>) => screen({ fundingType: "Business Funding", ...base, ...i } as ScreeningInput, DEFAULT_SETTINGS);

describe("screening", () => {
  it("1 Both 675 x3, $8k, 3 months", () => {
    const r = run({ fundingType: "Both", ...sc([675, 675, 675]), monthlyRevenue: 8000, businessStartDate: "2026-09-10", bizBankName: "Chase" });
    expect(r.routePersonal).toBe("Credit repair referral"); expect(r.sendReferral).toBe("Yes");
    expect(r.routeCdfi).toBe("CDFI review"); expect(r.routeMca).toBe("May qualify");
    expect(r.followUps).toMatch(/under 4 months/); expect(r.routeAlt).toBe("Not a match");
    expect(r.reviewFlags).toMatch(/under 12/);
  });
  it("2 Personal 680 x3", () => {
    const r = run({ fundingType: "Personal Funding", ...sc([680, 680, 680]) });
    expect(r.routePersonal).toBe("Personal funding review"); expect(r.sendReferral).toBe("No"); expect(r.routeCdfi).toBe("Not a match");
  });
  it("3 Personal 679 x3", () => {
    const r = run({ fundingType: "Personal Funding", ...sc([679, 679, 679]) });
    expect(r.routePersonal).toBe("Credit repair referral"); expect(r.routeCdfi).toBe("CDFI review");
  });
  it("4 Personal mixed", () => {
    const r = run({ fundingType: "Personal Funding", ...sc([679, 680, 705]) });
    expect(r.routePersonal).toBe("Henry review"); expect(r.sendReferral).toBe("No"); expect(r.routeCdfi).toBe("CDFI review");
  });
  it("5 Business 675/690/705", () => {
    const r = run({ ...sc([675, 690, 705]), ...biz });
    expect(r.routeCdfi).toBe("CDFI review"); expect(r.routeMca).toBe("May qualify"); expect(r.routeAlt).toBe("May qualify");
  });
  it("6 Business 680+", () => {
    const r = run({ ...sc([680, 690, 705]), ...biz });
    expect(r.routeCdfi).toBe("Not a match"); expect(r.routeMca).toBe("May qualify"); expect(r.routeAlt).toBe("May qualify");
  });
  it("7 Business 495/510/520 -> Team confirm", () => {
    expect(run({ ...sc([495, 510, 520]), ...biz }).routeAlt).toBe("Team confirm");
  });
  it("8 Business only never gets referral", () => {
    const r = run({ ...sc([675, 675, 675]), ...biz, monthlyRevenue: 8000 });
    expect(r.sendReferral).toBe("No"); expect(r.routePersonal).toBe("Not requested"); expect(r.routeCdfi).toBe("CDFI review"); expect(r.routeMca).toBe("May qualify");
  });
  it("9 Startup review", () => {
    const r = run({ ...sc([700, 700, 700]), ...biz, startupReview: true, hasStatements: false });
    expect(r.needsReview).toBe("Yes"); expect(r.reviewFlags).toMatch(/Startup/); expect(r.routeMca).toBe("May qualify"); expect(r.routeAlt).toBe("Not a match");
  });
  it("10 Unknown bank", () => {
    const r = run({ ...sc([700, 700, 700]), ...biz, bizBankName: "Hometown Savings", bizBankType: "Regional Bank" });
    expect(r.bankSystemType).toBe("Unrecognized"); expect(r.routeAlt).toBe("Team confirm");
  });
  it("11 Chime picked as major -> fintech, Alt not a match", () => {
    const r = run({ ...sc([700, 700, 700]), ...biz, bizBankName: "Chime", bizBankType: "Major Bank" });
    expect(r.bankSystemType).toBe("Fintech Bank"); expect(r.routeAlt).toBe("Not a match");
  });
  it("12 Revenue $7,999, 8 months", () => {
    const r = run({ ...sc([700, 700, 700]), ...biz, monthlyRevenue: 7999, businessStartDate: "2026-04-01" });
    expect(r.routeMca).toBe("Not a match"); expect(r.routeAlt).toBe("Not a match"); expect(r.reviewFlags).toMatch(/under 12/);
  });
  it("13 Manual credit review, two scores", () => {
    const r = run({ fundingType: "Personal Funding", exScore: 700, eqScore: 710, manualCreditReview: true });
    expect(r.routePersonal).toBe("Henry review"); expect(r.sendReferral).toBe("No");
  });
  it("14 Corrected type overrides lookup", () => {
    const r = run({ ...sc([700, 700, 700]), ...biz, bizBankName: "Chime", bizBankCorrected: "Major Bank" });
    expect(r.routeAlt).toBe("May qualify"); expect(r.bankSystemType).toBe("Fintech Bank");
  });
  it("500 and 680 boundaries are inclusive", () => {
    expect(run({ ...sc([500, 500, 500]), ...biz }).routeAlt).toBe("May qualify");
    expect(run({ fundingType: "Personal Funding", ...sc([680, 680, 680]) }).routePersonal).toBe("Personal funding review");
  });
});

describe("bank types", () => {
  it("Community Bank is a recognised type; accepted only when the partner list allows it", () => {
    const r = run({ ...sc([700, 700, 700]), ...biz, bizBankName: "Hometown Savings", bizBankType: "Community Bank", bizBankCorrected: "Community Bank" });
    expect(r.routeAlt).toBe("Not a match");
    const ok = screen({ fundingType: "Business Funding", ...base, ...sc([700, 700, 700]), ...biz, bizBankName: "Hometown Savings", bizBankCorrected: "Community Bank" } as ScreeningInput, { ...DEFAULT_SETTINGS, altAcceptedTypes: "major, regional, credit union, community" });
    expect(ok.routeAlt).toBe("May qualify");
  });
  it("old stored bank type names still work", () => {
    const r = run({ ...sc([700, 700, 700]), ...biz, bizBankName: "Hometown Savings", bizBankCorrected: "Regional bank" });
    expect(r.routeAlt).toBe("May qualify");
  });
});
