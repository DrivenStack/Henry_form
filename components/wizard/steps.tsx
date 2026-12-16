"use client";
import { useEffect, useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { LEGAL, LINKS } from "@/content/legal";
import * as O from "@/content/options";
import { CheckboxField, CheckGroup, MonthField, MultiSelect, NumberField, PhoneField, RadioCards, SelectField, Shell, TextArea, TextField } from "../form/inputs";
import { FileField } from "../form/FileField";
import { Dialog } from "../form/Dialog";
import { CreditAssistance, CreditGuide } from "./CreditGuide";
import { UPLOAD_BOX } from "@/content/creditGuide";
import { debtDiscrepancy, debtSummary, money, monthsCovered } from "@/lib/app/format";
import { stepSchema } from "@/lib/app/schema";
import { summaryGroups } from "@/lib/app/summary";
import { pruneValues, wantsBusiness, wantsPersonal } from "@/lib/app/pathway";
import type { AppValues, StepId } from "@/lib/app/types";

const Section = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <section className="space-y-5">{title && <h3 className="text-xl font-bold">{title}</h3>}{children}</section>
);

/** One checkbox that records both the text and the email consent. */
function ConsentBox() {
  const { control, setValue } = useFormContext<AppValues>();
  const on = useWatch({ control, name: "emailConsent" });
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-blue-700" checked={!!on}
        onChange={(e) => { setValue("smsConsent", e.target.checked, { shouldDirty: true }); setValue("emailConsent", e.target.checked, { shouldDirty: true, shouldValidate: true }); }} />
      <span className="text-navy">{LEGAL.combinedConsent}<span className="text-red-600" aria-hidden="true"> *</span><span className="sr-only"> (required)</span></span>
    </label>
  );
}

export function ContactStep() {
  const { control } = useFormContext<AppValues>();
  const v = useWatch({ control }) as AppValues;
  return (
    <Section>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="firstName" label="First Name" required autoComplete="given-name" />
        <TextField name="lastName" label="Last Name" required autoComplete="family-name" />
      </div>
      <TextField name="address1" label="Residential Street Address" required autoComplete="address-line1" />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField name="city" label="City" required autoComplete="address-level2" />
        <SelectField name="state" label="State" required options={O.US_STATES.map(([c, n]) => [c, n] as [string, string])} />
        <TextField name="zip" label="ZIP Code" required inputMode="numeric" autoComplete="postal-code" />
      </div>
      <Shell id="f-country" label="Country" required>
        <input id="f-country" className="input bg-gray-100" value="United States" readOnly aria-readonly="true" />
      </Shell>
      <div className="grid gap-5 sm:grid-cols-2">
        <PhoneField name="phone" label="Mobile Phone Number" required />
        <TextField name="email" label="Email Address" required type="email" autoComplete="email" inputMode="email" />
      </div>
      <fieldset className="space-y-3 card">
        <legend className="px-1 font-semibold text-navy">Communication preferences</legend>
        <ConsentBox />
        <p className="text-sm text-gray-700">{LEGAL.smsDisclosure}</p>
        <p className="text-sm text-gray-700">
          See our <a className="text-blue-700 underline" href={LINKS.privacy} target="_blank" rel="noopener noreferrer">Privacy Policy</a> and{" "}
          <a className="text-blue-700 underline" href={LINKS.terms} target="_blank" rel="noopener noreferrer">Terms of Service</a>.
        </p>
        {!v.emailConsent && <p className="text-sm text-red-700" role="status">Please agree to receive text messages and emails to continue.</p>}
      </fieldset>
    </Section>
  );
}

export function FundingStep() {
  const { control } = useFormContext<AppValues>();
  const v = useWatch({ control }) as AppValues;
  return (
    <Section>
      <RadioCards name="fundingType" label="What type of funding are you seeking?" required options={O.FUNDING_TYPES} />
      {wantsPersonal(v) && (
        <div className="space-y-5 card">
          <h3 className="text-lg font-bold">Personal funding request</h3>
          <NumberField name="personalAmount" label="How much personal capital are you seeking?" required currency help="Whole dollars, minimum $1,000." />
          <MultiSelect name="personalPurposes" label="What is the intended use of the personal capital?" required options={O.PERSONAL_PURPOSES} help="Select all that apply." />
          {v.personalPurposes?.includes("Other") && <TextArea name="personalPurposeOther" label="Please provide a brief description of how you intend to use the personal capital." required />}
          <SelectField name="personalTimeline" label="How soon do you need access to capital?" required options={O.TIMELINES} />
        </div>
      )}
      {wantsBusiness(v) && (
        <div className="space-y-5 card">
          <h3 className="text-lg font-bold">Business funding request</h3>
          <NumberField name="businessAmount" label="How much business capital are you seeking?" required currency help="Whole dollars, minimum $1,000." />
          <MultiSelect name="businessPurposes" label="What is the intended use of the business capital?" required options={O.BUSINESS_PURPOSES} help="Select all that apply." />
          {v.businessPurposes?.includes("Other") && <TextArea name="businessPurposeOther" label="Please provide a brief description of how you intend to use the business capital." required />}
          <SelectField name="businessTimeline" label="How soon does your business need access to capital?" required options={O.TIMELINES} />
        </div>
      )}
    </Section>
  );
}

export function CreditStep() {
  const { control, setValue, getValues } = useFormContext<AppValues>();
  const manual = useWatch({ control, name: "manualCreditReview" });
  const [open, setOpen] = useState(false); const [reason, setReason] = useState(""); const [e, setE] = useState("");
  return (
    <Section>
      <CreditGuide />
      <div className="space-y-1"><h3 className="text-xl font-bold text-navy">{UPLOAD_BOX.title}</h3><p className="text-sm">{UPLOAD_BOX.text}</p></div>
      <FileField category="report" label="Upload Your MyScoreIQ Credit Report" required multiple photoLibrary dropzone={
        <>
          <p className="text-3xl" aria-hidden="true">☁️</p>
          <p className="font-semibold text-navy">{UPLOAD_BOX.drag}</p>
          <p className="text-sm text-gray-600">or</p>
        </>
      } />
      <p className="text-sm text-gray-600">{UPLOAD_BOX.formats}</p>
      <p className="text-sm text-gray-700"><span aria-hidden="true">🔒 </span>{UPLOAD_BOX.secure}</p>
      <CheckboxField name="creditAuthorization" required>{LEGAL.creditAuthorization}</CheckboxField>
      <CreditAssistance />
      <div className="grid gap-5 sm:grid-cols-3">
        <NumberField name="exScore" label="Experian FICO Score" required={!manual} optionalTag={manual} placeholder="300 to 850" />
        <NumberField name="tuScore" label="TransUnion FICO Score" required={!manual} optionalTag={manual} placeholder="300 to 850" />
        <NumberField name="eqScore" label="Equifax FICO Score" required={!manual} optionalTag={manual} placeholder="300 to 850" />
      </div>
      {manual ? (
        <div className="card bg-blue-50 text-sm">
          <p><strong>Manual credit review requested.</strong> Missing bureau scores are optional for you.</p>
          <TextArea name="manualCreditReason" label="Why are you requesting a manual review?" required />
          <button type="button" className="text-blue-700 underline mt-2" onClick={() => setValue("manualCreditReview", false, { shouldDirty: true })}>Cancel manual review</button>
        </div>
      ) : (
        <button type="button" className="text-sm text-blue-700 underline" onClick={() => { setReason(getValues("manualCreditReason") ?? ""); setOpen(true); }}>Missing a bureau score? Request a manual credit review.</button>
      )}
      <Dialog open={open} title="Request a manual credit review" onClose={() => setOpen(false)}>
        <p className="mb-3 text-sm">Our team will review your file by hand. Tell us what is missing.</p>
        <label htmlFor="mcr" className="font-semibold">Explanation <span className="text-red-600">*</span></label>
        <textarea id="mcr" className="input mt-1" rows={3} value={reason} onChange={(ev) => setReason(ev.target.value)} />
        <p role="alert" className="text-sm text-red-700">{e}</p>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" className="btn btn-blue" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" className="btn btn-blue" onClick={() => { if (reason.trim().length < 5) return setE("Please explain what is missing."); setE(""); setValue("manualCreditReason", reason.trim(), { shouldDirty: true }); setValue("manualCreditReview", true, { shouldDirty: true }); setOpen(false); }}>Confirm</button>
        </div>
      </Dialog>
    </Section>
  );
}

export function IdentityStep() {
  return (
    <Section>
      <FileField category="photoId" label="Photo ID or Driver's License" required />
      <FileField category="ssn" label="Copy of Social Security Card" required help="Upload a copy of the card. Do not type your Social Security number anywhere." />
      <FileField category="proofAddress" label="Proof of Address" required help="For example a recent utility bill or bank statement showing your current address." />
    </Section>
  );
}

export function IncomeStep() {
  return (
    <Section>
      <NumberField name="grossMonthlyIncome" label="Gross Monthly Personal Income" required currency />
      <SelectField name="incomeSource" label="Source of Personal Income" required options={O.INCOME_SOURCES} />
      <CheckGroup name="personalProof" label="Proof of personal income" required options={O.PERSONAL_PROOF} render={(o) => (
        <div className="ml-8 space-y-3">
          {o === "Pay stubs" && <FileField category="payStubs" label="Upload Pay Stubs" required multiple />}
          {o === "Bank statements" && <FileField category="personalBank" label="Upload Personal Bank Statements" required multiple help="Your most recent 12 months." />}
          {o === "Tax returns" && <FileField category="personalTax" label="Upload Tax Returns" required multiple />}
          {o === "Other" && <><TextField name="personalOtherDesc" label="Describe this document" required /><FileField category="personalOther" label="Upload Document" required multiple /></>}
        </div>
      )} />
    </Section>
  );
}

export function BusinessStep() {
  const { control, setValue, getValues } = useFormContext<AppValues>();
  const v = useWatch({ control }) as AppValues;
  const [open, setOpen] = useState(false); const [reason, setReason] = useState(""); const [e, setE] = useState("");
  const months = monthsCovered(v.stmtFirst ?? "", v.stmtLast ?? "");
  return (
    <Section>
      <TextField name="bizName" label="Legal Business Name" required autoComplete="organization" />
      <TextField name="bizAddress1" label="Business Street Address" required />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField name="bizCity" label="City" required />
        <SelectField name="bizState" label="State" required options={O.US_STATES.map(([c, n]) => [c, n] as [string, string])} />
        <TextField name="bizZip" label="ZIP Code" required inputMode="numeric" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField name="entityType" label="Entity Type" required options={O.ENTITY_TYPES} />
        <SelectField name="industry" label="Industry" required options={O.INDUSTRIES} />
      </div>
      {v.industry === "Other" && <TextField name="industryOther" label="Describe your industry" required />}
      <div className="grid gap-5 sm:grid-cols-2">
        <MonthField name="bizStart" label="Business Start Date" required />
        <NumberField name="ownership" label="Your Ownership Percentage" required suffix="%" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <NumberField name="monthlyRevenue" label="Gross Monthly Business Revenue" required currency />
        <NumberField name="annualRevenue" label="Annual Gross Business Revenue" required currency />
      </div>
      <CheckGroup name="bizProof" label="Proof of business revenue" required options={O.BUSINESS_PROOF} render={(o) => (
        <div className="ml-8 space-y-3">
          {o === "Bank statements" && <p className="text-sm text-gray-700">Your business bank statements below count as this proof.</p>}
          {o === "Tax returns" && <FileField category="bizTax" label="Upload Business Tax Returns" required multiple />}
          {o === "Profit and loss statement" && <FileField category="bizPL" label="Upload Profit and Loss Statement" required multiple />}
          {o === "Other" && <><TextField name="bizOtherDesc" label="Describe this document" required /><FileField category="bizOther" label="Upload Document" required multiple /></>}
        </div>
      )} />
      <section className="space-y-5 card">
        <h3 className="text-lg font-bold">Business banking</h3>
        {v.startupReview ? (
          <div className="bg-blue-50 rounded-lg p-3 text-sm">
            <p><strong>Startup review requested.</strong> Bank details and statements are optional for you.</p>
            <TextArea name="startupReason" label="Tell us about your situation" required />
            <button type="button" className="text-blue-700 underline mt-2" onClick={() => setValue("startupReview", false, { shouldDirty: true })}>Cancel startup review</button>
          </div>
        ) : (
          <>
            <TextField name="bankName" label="Business Bank or Credit Union Name" required />
            <SelectField name="bankType" label="Bank Type" required options={O.BANK_TYPES} />
            <div className="rounded-lg bg-blue-50 p-4 space-y-2 text-sm text-navy">
              <h4 className="font-bold text-base">Business Bank Statement Requirements</h4>
              <p>Your business must have been operating for a minimum of four months to meet the eligibility requirements of certain lending partners.</p>
              <p>Please upload a minimum of four consecutive months of your most recent business bank statements. If available, we recommend providing up to 12 months of statements to help us evaluate additional funding opportunities for your business.</p>
              <p>You may upload individual PDF files or a combined PDF document.</p>
            </div>
            <FileField category="bizBankStatements" label="Business Bank Statements" required multiple pdfOnly />
            <div className="grid gap-5 sm:grid-cols-2">
              <MonthField name="stmtFirst" label="Statements cover: First month" required yearsBack={4} />
              <MonthField name="stmtLast" label="Statements cover: Last month" required yearsBack={4} />
            </div>
            {months !== null && months >= 1 && <p className="text-sm text-gray-700" role="status">Months covered: {months}</p>}
            <button type="button" className="text-sm text-blue-700 underline" onClick={() => { setReason(getValues("startupReason") ?? ""); setOpen(true); }}>No business bank account yet, or fewer than 4 months of statements? Request a startup review.</button>
          </>
        )}
      </section>
      <Dialog open={open} title="Request a startup review" onClose={() => setOpen(false)}>
        <p className="mb-3 text-sm">Our team will review your business by hand. Bank details and statements become optional.</p>
        <label htmlFor="sr" className="font-semibold">Explanation <span className="text-red-600">*</span></label>
        <textarea id="sr" className="input mt-1" rows={3} value={reason} onChange={(ev) => setReason(ev.target.value)} />
        <p role="alert" className="text-sm text-red-700">{e}</p>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" className="btn btn-blue" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" className="btn btn-blue" onClick={() => { if (reason.trim().length < 5) return setE("Please explain your situation."); setE(""); setValue("startupReason", reason.trim(), { shouldDirty: true }); setValue("startupReview", true, { shouldDirty: true }); setOpen(false); }}>Confirm</button>
        </div>
      </Dialog>
    </Section>
  );
}

export function DebtStep() {
  const { control } = useFormContext<AppValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "debts" });
  const v = useWatch({ control }) as AppValues;
  const s = debtSummary(v.debts ?? []);
  useEffect(() => { if (v.hasDebt === "Yes" && fields.length === 0) append({ creditor: "", type: "", balance: undefined, payment: undefined, freq: "" }); }, [v.hasDebt, fields.length, append]);
  return (
    <Section>
      <RadioCards name="hasDebt" label="Does your business have outstanding debt?" required options={["Yes", "No"]} columns={2} />
      {v.hasDebt === "Yes" && (
        <>
          <NumberField name="totalDebt" label="Total outstanding business debt" required currency />
          {fields.map((f, i) => (
            <div key={f.id} className="card space-y-4">
              <div className="flex items-center justify-between"><h3 className="font-bold">Creditor {i + 1}</h3>
                {fields.length > 1 && <button type="button" className="text-red-700 underline" onClick={() => remove(i)}>Remove</button>}</div>
              <TextField name={`debts.${i}.creditor`} label="Creditor Name" required />
              <SelectField name={`debts.${i}.type`} label="Financing Type" required options={O.FINANCING_TYPES} />
              <div className="grid gap-5 sm:grid-cols-3">
                <NumberField name={`debts.${i}.balance`} label="Remaining Balance" required currency />
                <NumberField name={`debts.${i}.payment`} label="Payment Amount" required currency />
                <SelectField name={`debts.${i}.freq`} label="Payment Frequency" required options={O.PAY_FREQ} />
              </div>
            </div>
          ))}
          {fields.length < 15 && <button type="button" className="btn btn-blue" onClick={() => append({ creditor: "", type: "", balance: undefined, payment: undefined, freq: "" })}>+ Add Another Business Debt</button>}
          <div className="card bg-gray-50" aria-live="polite">
            <p>Total of balances listed: <strong>{money(s.balance)}</strong></p>
            <p>Estimated monthly payments: <strong>{money(s.monthly)}</strong></p>
            {typeof v.totalDebt === "number" && v.debts.length > 0 && debtDiscrepancy(v.totalDebt, v.debts) && (
              <p className="mt-2 text-sm text-gray-700">The total you entered doesn&apos;t match the balances listed. You can continue, our team will review it.</p>
            )}
          </div>
        </>
      )}
    </Section>
  );
}

export function ReviewStep({ onEdit }: { onEdit: (s: StepId) => void }) {
  const { control } = useFormContext<AppValues>();
  const v = useWatch({ control }) as AppValues;
  const groups = summaryGroups(pruneValues(v));
  return (
    <Section>
      <div className="space-y-4">
        {groups.map((g) => (
          <div key={g.step} className="card">
            <div className="flex items-center justify-between"><h3 className="text-lg font-bold">{g.title}</h3>
              <button type="button" className="text-blue-700 underline" onClick={() => onEdit(g.step)} aria-label={`Edit ${g.title}`}>Edit</button></div>
            <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[14rem_1fr] text-sm">
              {g.rows.map(([k, val]) => (<div key={k} className="contents"><dt className="font-semibold text-navy">{k}</dt><dd className="break-words">{val || "-"}</dd></div>))}
            </dl>
          </div>
        ))}
      </div>
      <CheckboxField name="authorizationAccepted" required><strong>Application Review Authorization.</strong> {LEGAL.authorization}</CheckboxField>
      <TextField name="signatureName" label="Full Legal Name" required autoComplete="name" />
      <div className="rounded-lg border-2 border-dashed border-gray-400 p-4 min-h-[88px] flex items-center" aria-label="Signature preview">
        <span className="text-4xl text-navy" style={{ fontFamily: "var(--font-script), cursive" }}>{v.signatureName || <span className="text-gray-400 text-base" style={{ fontFamily: "inherit" }}>Your signature will appear here</span>}</span>
      </div>
      <CheckboxField name="signatureAdopted" required>{LEGAL.signatureAck}</CheckboxField>
    </Section>
  );
}

export const STEP_COMPONENTS = { contact: ContactStep, funding: FundingStep, credit: CreditStep, identity: IdentityStep, income: IncomeStep, business: BusinessStep, debt: DebtStep } as const;
export const contactComplete = (v: AppValues) => stepSchema("contact", v).safeParse(v).success;
