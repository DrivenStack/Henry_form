import { emptyValues, type AppValues, type FileCat, type StepId } from "./types";

export const STEP_LABELS: Record<StepId, string> = {
  contact: "Your Information", funding: "Funding Request", credit: "Credit Report", identity: "Identity Documents",
  income: "Personal Income", business: "Business Details", debt: "Business Debt", review: "Review and Sign",
};

export const wantsPersonal = (v: Pick<AppValues, "fundingType">) => v.fundingType === "Personal Funding" || v.fundingType === "Both";
export const wantsBusiness = (v: Pick<AppValues, "fundingType">) => v.fundingType === "Business Funding" || v.fundingType === "Both";

/** Steps shown for a pathway, in order. Before a choice is made only the common steps appear. */
export function stepsFor(t: AppValues["fundingType"]): StepId[] {
  if (t === "Personal Funding") return ["contact", "funding", "credit", "identity", "income", "review"];
  if (t === "Business Funding") return ["contact", "funding", "credit", "identity", "business", "debt", "review"];
  if (t === "Both") return ["contact", "funding", "credit", "identity", "income", "business", "debt", "review"];
  return ["contact", "funding", "credit", "identity", "review"];
}

const PERSONAL_FILES: FileCat[] = ["payStubs", "personalBank", "personalTax", "personalOther"];
const BUSINESS_FILES: FileCat[] = ["bizBankStatements", "bizTax", "bizPL", "bizOther"];

/** Drop every answer that does not belong to the chosen pathway (also tidies options that were un-ticked). */
export function pruneValues(v: AppValues): AppValues {
  const blank = emptyValues();
  const out: AppValues = { ...v, files: { ...v.files } };
  if (!wantsPersonal(v)) {
    out.personalAmount = undefined; out.personalPurposes = []; out.personalPurposeOther = ""; out.personalTimeline = "";
    out.grossMonthlyIncome = undefined; out.incomeSource = ""; out.personalProof = []; out.personalOtherDesc = "";
    PERSONAL_FILES.forEach((c) => delete out.files[c]);
  } else {
    if (!v.personalPurposes.includes("Other")) out.personalPurposeOther = "";
    const keep: Record<string, FileCat> = { "Pay stubs": "payStubs", "Bank statements": "personalBank", "Tax returns": "personalTax", Other: "personalOther" };
    PERSONAL_FILES.forEach((c) => { if (!v.personalProof.includes(Object.keys(keep).find((k) => keep[k] === c)!)) delete out.files[c]; });
    if (!v.personalProof.includes("Other")) out.personalOtherDesc = "";
  }
  if (!wantsBusiness(v)) {
    Object.assign(out, {
      businessAmount: undefined, businessPurposes: [], businessPurposeOther: "", businessTimeline: "",
      bizName: "", bizAddress1: "", bizCity: "", bizState: "", bizZip: "", entityType: "", industry: "", industryOther: "", bizStart: "",
      ownership: undefined, monthlyRevenue: undefined, annualRevenue: undefined, bizProof: [], bizOtherDesc: "",
      bankName: "", bankType: "", stmtFirst: "", stmtLast: "", startupReview: false, startupReason: "",
      hasDebt: "", totalDebt: undefined, debts: [],
    } satisfies Partial<AppValues>);
    BUSINESS_FILES.forEach((c) => delete out.files[c]);
  } else {
    if (!v.businessPurposes.includes("Other")) out.businessPurposeOther = "";
    if (v.industry !== "Other") out.industryOther = "";
    if (v.startupReview) { out.bankName = ""; out.bankType = ""; out.stmtFirst = ""; out.stmtLast = ""; delete out.files.bizBankStatements; }
    else out.startupReason = "";
    if (!v.bizProof.includes("Tax returns")) delete out.files.bizTax;
    if (!v.bizProof.includes("Profit and loss statement")) delete out.files.bizPL;
    if (!v.bizProof.includes("Other")) { delete out.files.bizOther; out.bizOtherDesc = ""; }
    if (v.hasDebt !== "Yes") { out.totalDebt = undefined; out.debts = []; }
  }
  if (!v.manualCreditReview) out.manualCreditReason = "";
  void blank;
  return out;
}
