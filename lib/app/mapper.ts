import { LEGAL } from "../../content/legal";
import { debtDiscrepancy, debtSummary, monthsCovered, money, toE164 } from "./format";
import { wantsBusiness, wantsPersonal } from "./pathway";
import { FILE_LABELS } from "./summary";
import type { AppValues, FileCat } from "./types";

/** Standard GHL contact fields. */
export function standardFields(v: AppValues) {
  return {
    firstName: v.firstName.trim(), lastName: v.lastName.trim(), email: v.email.trim().toLowerCase(), phone: toE164(v.phone),
    address1: v.address1.trim(), city: v.city.trim(), state: v.state, postalCode: v.zip, country: "US",
    ...(wantsBusiness(v) && v.bizName ? { companyName: v.bizName.trim() } : {}),
  };
}

export const FILE_FIELD: Record<FileCat, string> = {
  report: "YFF MyScoreIQ Report", photoId: "YFF Photo ID", ssn: "YFF SSN Card", proofAddress: "YFF Proof of Address",
  payStubs: "YFF Personal Pay Stubs", personalBank: "YFF Personal Bank Statements", personalTax: "YFF Personal Tax Returns", personalOther: "YFF Personal Other Proof",
  bizBankStatements: "YFF Business Bank Statements", bizTax: "YFF Business Tax Returns", bizPL: "YFF Business Profit and Loss", bizOther: "YFF Business Other Proof",
};

export function consentFields(v: AppValues, now: string) {
  return {
    "YFF SMS Consent": v.smsConsent ? ["I agree"] : [], "YFF Email Consent": v.emailConsent ? ["I agree"] : [],
    "YFF Consent Timestamp": now, "YFF Consent Text Version": LEGAL.version,
  };
}

export function documentsIndex(v: AppValues): string {
  const lines: string[] = [];
  for (const [cat, fs] of Object.entries(v.files) as [FileCat, NonNullable<AppValues["files"][FileCat]>][])
    for (const f of fs) lines.push(`${FILE_LABELS[cat]} | ${f.fileName} | ${f.url}`);
  return lines.join("\n");
}

/** Custom field values for a PRUNED application. Only the chosen pathway produces keys. */
export function answerFields(v: AppValues): Record<string, unknown> {
  const o: Record<string, unknown> = {
    "YFF Funding Type": v.fundingType,
    "YFF Experian FICO": v.exScore, "YFF Equifax FICO": v.eqScore, "YFF TransUnion FICO": v.tuScore,
    "YFF Credit Review Authorization": v.creditAuthorization ? ["I authorize"] : [],
    "YFF Credit Authorized At": v.creditAuthorization ? v.creditAuthorizedAt || undefined : undefined,
    "YFF Manual Credit Review": v.manualCreditReview ? "Yes" : "No",
    "YFF Manual Credit Review Reason": v.manualCreditReason,
  };
  if (wantsPersonal(v)) Object.assign(o, {
    "YFF Personal Amount": v.personalAmount, "YFF Personal Purposes": v.personalPurposes, "YFF Personal Purpose Other": v.personalPurposeOther,
    "YFF Personal Timeline": v.personalTimeline, "YFF Gross Monthly Income": v.grossMonthlyIncome, "YFF Income Source": v.incomeSource,
    "YFF Personal Proof Types": v.personalProof, "YFF Personal Other Proof Description": v.personalOtherDesc,
  });
  if (wantsBusiness(v)) {
    const sum = debtSummary(v.debts);
    Object.assign(o, {
      "YFF Business Amount": v.businessAmount, "YFF Business Purposes": v.businessPurposes, "YFF Business Purpose Other": v.businessPurposeOther,
      "YFF Business Timeline": v.businessTimeline, "YFF Business Address": v.bizAddress1, "YFF Business City": v.bizCity,
      "YFF Business State": v.bizState, "YFF Business ZIP": v.bizZip, "YFF Entity Type": v.entityType,
      "YFF Industry": v.industry === "Other" ? v.industryOther : v.industry, "YFF Business Start Date": v.bizStart ? `${v.bizStart}-01` : undefined,
      "YFF Ownership Percent": v.ownership, "YFF Monthly Revenue": v.monthlyRevenue, "YFF Annual Gross Revenue": v.annualRevenue,
      "YFF Business Proof Types": v.bizProof, "YFF Business Other Proof Description": v.bizOtherDesc,
      "YFF Business Bank Name": v.bankName, "YFF Business Bank Type": v.bankType || undefined,
      "YFF Statements First Month": v.stmtFirst, "YFF Statements Last Month": v.stmtLast,
      "YFF Statement Months": monthsCovered(v.stmtFirst, v.stmtLast) ?? undefined,
      "YFF Startup Review": v.startupReview ? "Yes" : "No", "YFF Startup Review Reason": v.startupReason,
      "YFF Has Business Debts": v.hasDebt,
    });
    if (v.hasDebt === "Yes") Object.assign(o, {
      "YFF Total Business Debt": v.totalDebt,
      "YFF Business Debts Detail": v.debts.map((d, i) => `${i + 1}. ${d.creditor} | ${d.type} | balance ${money(d.balance)} | payment ${money(d.payment)} ${d.freq}`).join("\n"),
      "YFF Debt Balance Sum": sum.balance, "YFF Debt Est Monthly Payment": sum.monthly,
      "YFF Debt Discrepancy": debtDiscrepancy(v.totalDebt, v.debts) ? "Yes" : "No",
    });
  }
  // empty strings / empty selections are not written (GHL rejects some of them)
  for (const k of Object.keys(o)) if (o[k] === "" || o[k] === undefined || (Array.isArray(o[k]) && !(o[k] as unknown[]).length && !k.includes("Consent"))) delete o[k];
  return o;
}

export function noteSummary(v: AppValues, appId: string): string {
  const p = [`Application ${appId} submitted.`, `${v.firstName} ${v.lastName}, ${v.fundingType}.`];
  if (wantsPersonal(v)) p.push(`Personal: ${money(v.personalAmount)} for ${v.personalPurposes.join(", ")}.`);
  if (wantsBusiness(v)) p.push(`Business: ${v.bizName}, ${money(v.businessAmount)} for ${v.businessPurposes.join(", ")}.`);
  p.push(`FICO: Experian ${v.exScore ?? "-"}, TransUnion ${v.tuScore ?? "-"}, Equifax ${v.eqScore ?? "-"}.`);
  if (v.manualCreditReview) p.push("Manual credit review requested.");
  if (v.startupReview) p.push("Startup review requested.");
  return p.join("\n");
}
