import { z } from "zod";
import { flags } from "../../content/legal";
import { US_STATES } from "../../content/options";
import { isValidUsPhone, monthsCovered } from "./format";
import { stepsFor, wantsBusiness, wantsPersonal } from "./pathway";
import type { AppValues, FileCat, StepId } from "./types";

const req = (label: string) => z.string().trim().min(1, `${label} is required.`);
const stateCodes = new Set(US_STATES.map((s) => s[0]));
const state = z.string().refine((s) => stateCodes.has(s), "Please select a state.");
const zip = z.string().regex(/^\d{5}(-\d{4})?$/, "Enter a 5 digit ZIP code or ZIP+4.");
const score = (bureau: string) =>
  z.number({ error: `Please enter your ${bureau} FICO score. If your report is missing it, download the complete three-bureau report from MyScoreIQ.` })
    .int("Enter a whole number.").min(300, "Scores run from 300 to 850.").max(850, "Scores run from 300 to 850.");

const fileOk = (v: AppValues, c: FileCat) => (v.files[c]?.length ?? 0) > 0;
type Ctx = z.RefinementCtx;
const add = (ctx: Ctx, path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
const needFile = (v: AppValues, ctx: Ctx, c: FileCat, message: string) => { if (!fileOk(v, c)) add(ctx, ["files", c], message); };

/** Zod shape loosely describing every field; each step then refines only its own fields. */
const base = z.object({}).passthrough();

export function stepSchema(step: StepId, v: AppValues): z.ZodType<unknown> {
  switch (step) {
    case "contact":
      return z.object({
        firstName: req("First name"), lastName: req("Last name"), address1: req("Street address"), city: req("City"),
        state, zip,
        phone: z.string().refine(isValidUsPhone, "Enter a valid US mobile phone number."),
        email: z.string().trim().email("Enter a valid email address."),
        smsConsent: flags.requireSms ? z.literal(true, { error: "Please agree to text messages to continue." }) : z.boolean(),
        emailConsent: flags.requireEmail ? z.literal(true, { error: "Please agree to emails to continue." }) : z.boolean(),
      });
    case "funding":
      return base.superRefine((raw, ctx) => {
        const x = raw as unknown as AppValues;
        if (!x.fundingType) return add(ctx, ["fundingType"], "Please choose a funding type.");
        if (wantsPersonal(x)) {
          if (!(typeof x.personalAmount === "number" && x.personalAmount >= 1000)) add(ctx, ["personalAmount"], "Enter an amount of at least $1,000.");
          if (!x.personalPurposes.length) add(ctx, ["personalPurposes"], "Select at least one intended use.");
          if (x.personalPurposes.includes("Other") && !(x.personalPurposeOther.trim().length >= 10 && x.personalPurposeOther.trim().length <= 500))
            add(ctx, ["personalPurposeOther"], "Please describe the use in 10 to 500 characters.");
          if (!x.personalTimeline) add(ctx, ["personalTimeline"], "Please choose a timeline.");
        }
        if (wantsBusiness(x)) {
          if (!(typeof x.businessAmount === "number" && x.businessAmount >= 1000)) add(ctx, ["businessAmount"], "Enter an amount of at least $1,000.");
          if (!x.businessPurposes.length) add(ctx, ["businessPurposes"], "Select at least one intended use.");
          if (x.businessPurposes.includes("Other") && !(x.businessPurposeOther.trim().length >= 10 && x.businessPurposeOther.trim().length <= 500))
            add(ctx, ["businessPurposeOther"], "Please describe the use in 10 to 500 characters.");
          if (!x.businessTimeline) add(ctx, ["businessTimeline"], "Please choose a timeline.");
        }
      });
    case "credit":
      return base.superRefine((raw, ctx) => {
        const x = raw as unknown as AppValues;
        needFile(x, ctx, "report", "Please upload your MyScoreIQ credit report (PDF).");
        const names: [keyof AppValues, string][] = [["exScore", "Experian"], ["tuScore", "TransUnion"], ["eqScore", "Equifax"]];
        for (const [k, name] of names) {
          const val = x[k];
          if (x.manualCreditReview && (val === undefined || val === null || Number.isNaN(val))) continue;
          const r = score(name).safeParse(val);
          if (!r.success) add(ctx, [k], r.error.issues[0].message);
        }
        if (x.manualCreditReview && x.manualCreditReason.trim().length < 5) add(ctx, ["manualCreditReason"], "Please explain why you are requesting a manual review.");
      });
    case "identity":
      return base.superRefine((raw, ctx) => {
        const x = raw as unknown as AppValues;
        needFile(x, ctx, "photoId", "Please upload your photo ID or driver's license.");
        needFile(x, ctx, "ssn", "Please upload a copy of your Social Security card.");
        needFile(x, ctx, "proofAddress", "Please upload proof of address.");
      });
    case "income":
      return base.superRefine((raw, ctx) => {
        const x = raw as unknown as AppValues;
        if (typeof x.grossMonthlyIncome !== "number") add(ctx, ["grossMonthlyIncome"], "Enter your gross monthly income.");
        if (!x.incomeSource) add(ctx, ["incomeSource"], "Please choose a source of income.");
        if (!x.personalProof.length) add(ctx, ["personalProof"], "Select at least one type of proof.");
        if (x.personalProof.includes("Pay stubs")) needFile(x, ctx, "payStubs", "Please upload your pay stubs.");
        if (x.personalProof.includes("Bank statements")) needFile(x, ctx, "personalBank", "Please upload your personal bank statements.");
        if (x.personalProof.includes("Tax returns")) needFile(x, ctx, "personalTax", "Please upload your tax returns.");
        if (x.personalProof.includes("Other")) {
          if (!x.personalOtherDesc.trim()) add(ctx, ["personalOtherDesc"], "Please describe this document.");
          needFile(x, ctx, "personalOther", "Please upload the document.");
        }
      });
    case "business":
      return base.superRefine((raw, ctx) => {
        const x = raw as unknown as AppValues;
        const r = (k: keyof AppValues, label: string) => { if (!String(x[k] ?? "").trim()) add(ctx, [k], `${label} is required.`); };
        r("bizName", "Legal business name"); r("bizAddress1", "Business street address"); r("bizCity", "City");
        if (!stateCodes.has(x.bizState)) add(ctx, ["bizState"], "Please select a state.");
        if (!/^\d{5}(-\d{4})?$/.test(x.bizZip)) add(ctx, ["bizZip"], "Enter a 5 digit ZIP code or ZIP+4.");
        r("entityType", "Entity type"); r("industry", "Industry");
        if (x.industry === "Other") r("industryOther", "Industry description");
        if (!/^\d{4}-\d{2}$/.test(x.bizStart)) add(ctx, ["bizStart"], "Choose the month and year your business started.");
        else if (x.bizStart > new Date().toISOString().slice(0, 7)) add(ctx, ["bizStart"], "The start date cannot be in the future.");
        if (!(typeof x.ownership === "number" && x.ownership >= 1 && x.ownership <= 100)) add(ctx, ["ownership"], "Enter a percentage from 1 to 100.");
        if (typeof x.monthlyRevenue !== "number") add(ctx, ["monthlyRevenue"], "Enter your gross monthly business revenue.");
        if (typeof x.annualRevenue !== "number") add(ctx, ["annualRevenue"], "Enter your annual gross business revenue.");
        if (!x.bizProof.length) add(ctx, ["bizProof"], "Select at least one type of proof.");
        if (x.bizProof.includes("Tax returns")) needFile(x, ctx, "bizTax", "Please upload your business tax returns.");
        if (x.bizProof.includes("Profit and loss statement")) needFile(x, ctx, "bizPL", "Please upload your profit and loss statement.");
        if (x.bizProof.includes("Other")) {
          if (!x.bizOtherDesc.trim()) add(ctx, ["bizOtherDesc"], "Please describe this document.");
          needFile(x, ctx, "bizOther", "Please upload the document.");
        }
        if (x.startupReview) {
          if (x.startupReason.trim().length < 5) add(ctx, ["startupReason"], "Please explain your situation.");
        } else {
          r("bankName", "Bank or credit union name");
          if (!x.bankType) add(ctx, ["bankType"], "Please choose a bank type.");
          needFile(x, ctx, "bizBankStatements", "Please upload your business bank statements.");
          const n = monthsCovered(x.stmtFirst, x.stmtLast);
          if (n === null) add(ctx, ["stmtLast"], "Choose the first and last month your statements cover.");
          else if (n < 4 || n > 12) add(ctx, ["stmtLast"], `Your statements cover ${n} month${n === 1 ? "" : "s"}. Please provide 4 to 12 consecutive months.`);
        }
      });
    case "debt":
      return base.superRefine((raw, ctx) => {
        const x = raw as unknown as AppValues;
        if (!x.hasDebt) return add(ctx, ["hasDebt"], "Please choose Yes or No.");
        if (x.hasDebt === "No") return;
        if (typeof x.totalDebt !== "number") add(ctx, ["totalDebt"], "Enter your total outstanding business debt.");
        if (x.debts.length < 1) add(ctx, ["debts"], "Add at least one creditor.");
        if (x.debts.length > 15) add(ctx, ["debts"], "You can add up to 15 creditors.");
        x.debts.forEach((d, i) => {
          if (!d.creditor.trim()) add(ctx, ["debts", i, "creditor"], "Creditor name is required.");
          if (!d.type) add(ctx, ["debts", i, "type"], "Choose a financing type.");
          if (typeof d.balance !== "number") add(ctx, ["debts", i, "balance"], "Enter the remaining balance.");
          if (typeof d.payment !== "number") add(ctx, ["debts", i, "payment"], "Enter the payment amount.");
          if (!d.freq) add(ctx, ["debts", i, "freq"], "Choose a payment frequency.");
        });
      });
    case "review":
      return base.superRefine((raw, ctx) => {
        const x = raw as unknown as AppValues;
        if (!x.authorizationAccepted) add(ctx, ["authorizationAccepted"], "Please accept the Application Review Authorization.");
        if (x.signatureName.trim().length < 2) add(ctx, ["signatureName"], "Please type your full legal name.");
        if (!x.signatureAdopted) add(ctx, ["signatureAdopted"], "Please adopt your electronic signature.");
      });
  }
}

export interface StepError { step: StepId; path: string; message: string }

/** Combined, pathway aware validation of every relevant step (used on final submission, server side). */
export function validateAll(v: AppValues): { ok: true } | { ok: false; errors: StepError[] } {
  const errors: StepError[] = [];
  for (const step of stepsFor(v.fundingType)) {
    const r = stepSchema(step, v).safeParse(v);
    if (!r.success) for (const i of r.error.issues) errors.push({ step, path: i.path.join("."), message: i.message });
  }
  return errors.length ? { ok: false, errors } : { ok: true };
}

/** Are all required uploads present for the pathway (exceptions honored)? */
export function docsComplete(v: AppValues): boolean {
  const need: FileCat[] = ["report", "photoId", "ssn", "proofAddress"];
  if (wantsPersonal(v)) {
    if (v.personalProof.includes("Pay stubs")) need.push("payStubs");
    if (v.personalProof.includes("Bank statements")) need.push("personalBank");
    if (v.personalProof.includes("Tax returns")) need.push("personalTax");
    if (v.personalProof.includes("Other")) need.push("personalOther");
  }
  if (wantsBusiness(v)) {
    if (!v.startupReview) need.push("bizBankStatements");
    if (v.bizProof.includes("Tax returns")) need.push("bizTax");
    if (v.bizProof.includes("Profit and loss statement")) need.push("bizPL");
    if (v.bizProof.includes("Other")) need.push("bizOther");
  }
  return need.every((c) => fileOk(v, c));
}
