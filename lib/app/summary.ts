import { debtSummary, money, monthsCovered } from "./format";
import { stepsFor, wantsBusiness, wantsPersonal } from "./pathway";
import type { AppValues, FileCat, StepId, UploadedFile } from "./types";

export interface SummaryGroup { step: StepId; title: string; rows: [string, string][] }

export const FILE_LABELS: Record<FileCat, string> = {
  report: "MyScoreIQ credit report", photoId: "Photo ID or driver's license", ssn: "Social Security card copy", proofAddress: "Proof of address",
  payStubs: "Pay stubs", personalBank: "Personal bank statements", personalTax: "Personal tax returns", personalOther: "Other personal document",
  bizBankStatements: "Business bank statements", bizTax: "Business tax returns", bizPL: "Profit and loss statement", bizOther: "Other business document",
};
const names = (fs?: UploadedFile[]) => (fs?.length ? fs.map((f) => f.fileName).join(", ") : "None");
const list = (a: string[]) => (a.length ? a.join(", ") : "None");
const yes = (b: boolean) => (b ? "Yes" : "No");

/** Every answer for the pathway, grouped by step. File names only. Used by the review page and the PDF. */
export function summaryGroups(v: AppValues): SummaryGroup[] {
  const g: SummaryGroup[] = [];
  g.push({ step: "contact", title: "Your Information", rows: [
    ["Name", `${v.firstName} ${v.lastName}`], ["Address", `${v.address1}, ${v.city}, ${v.state} ${v.zip}, United States`],
    ["Mobile phone", v.phone], ["Email", v.email], ["Agreed to text messages and emails", yes(v.smsConsent && v.emailConsent)],
  ] });
  const fr: [string, string][] = [["Funding type", v.fundingType]];
  if (wantsPersonal(v)) {
    fr.push(["Personal capital requested", money(v.personalAmount)], ["Personal use", list(v.personalPurposes)]);
    if (v.personalPurposes.includes("Other")) fr.push(["Personal use (other)", v.personalPurposeOther]);
    fr.push(["Personal timeline", v.personalTimeline]);
  }
  if (wantsBusiness(v)) {
    fr.push(["Business capital requested", money(v.businessAmount)], ["Business use", list(v.businessPurposes)]);
    if (v.businessPurposes.includes("Other")) fr.push(["Business use (other)", v.businessPurposeOther]);
    fr.push(["Business timeline", v.businessTimeline]);
  }
  g.push({ step: "funding", title: "Funding Request", rows: fr });
  const cr: [string, string][] = [["Credit report", names(v.files.report)], ["Authorized credit report review", yes(v.creditAuthorization)], ["Experian FICO", String(v.exScore ?? "Not provided")], ["TransUnion FICO", String(v.tuScore ?? "Not provided")], ["Equifax FICO", String(v.eqScore ?? "Not provided")]];
  if (v.manualCreditReview) cr.push(["Manual credit review requested", v.manualCreditReason]);
  g.push({ step: "credit", title: "Credit Report", rows: cr });
  g.push({ step: "identity", title: "Identity Documents", rows: [["Photo ID", names(v.files.photoId)], ["Social Security card copy", names(v.files.ssn)], ["Proof of address", names(v.files.proofAddress)]] });
  if (wantsPersonal(v)) {
    const r: [string, string][] = [["Gross monthly income", money(v.grossMonthlyIncome)], ["Income source", v.incomeSource], ["Proof of income", list(v.personalProof)]];
    (["payStubs", "personalBank", "personalTax", "personalOther"] as FileCat[]).forEach((c) => { if (v.files[c]?.length) r.push([FILE_LABELS[c], names(v.files[c])]); });
    if (v.personalProof.includes("Other")) r.push(["Other document description", v.personalOtherDesc]);
    g.push({ step: "income", title: "Personal Income", rows: r });
  }
  if (wantsBusiness(v)) {
    const r: [string, string][] = [
      ["Legal business name", v.bizName], ["Business address", `${v.bizAddress1}, ${v.bizCity}, ${v.bizState} ${v.bizZip}`], ["Entity type", v.entityType],
      ["Industry", v.industry === "Other" ? `Other: ${v.industryOther}` : v.industry], ["Business start", v.bizStart], ["Ownership", `${v.ownership ?? ""}%`],
      ["Gross monthly revenue", money(v.monthlyRevenue)], ["Annual gross revenue", money(v.annualRevenue)], ["Proof of revenue", list(v.bizProof)],
    ];
    if (v.startupReview) r.push(["Startup review requested", v.startupReason]);
    else r.push(["Bank", v.bankName], ["Bank type", v.bankType], ["Statements", `${v.stmtFirst} to ${v.stmtLast} (${monthsCovered(v.stmtFirst, v.stmtLast) ?? "?"} months)`], ["Statement files", names(v.files.bizBankStatements)]);
    (["bizTax", "bizPL", "bizOther"] as FileCat[]).forEach((c) => { if (v.files[c]?.length) r.push([FILE_LABELS[c], names(v.files[c])]); });
    g.push({ step: "business", title: "Business Details", rows: r });
    const d: [string, string][] = [["Outstanding business debt", v.hasDebt]];
    if (v.hasDebt === "Yes") {
      d.push(["Total debt entered", money(v.totalDebt)]);
      v.debts.forEach((x, i) => d.push([`Creditor ${i + 1}`, `${x.creditor}, ${x.type}, balance ${money(x.balance)}, payment ${money(x.payment)} ${x.freq}`]));
      const s = debtSummary(v.debts);
      d.push(["Sum of balances", money(s.balance)], ["Estimated monthly payments", money(s.monthly)]);
    }
    g.push({ step: "debt", title: "Business Debt", rows: d });
  }
  const order = stepsFor(v.fundingType);
  return g.sort((a, b) => order.indexOf(a.step) - order.indexOf(b.step));
}
