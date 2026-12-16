export type FundingType = "Personal Funding" | "Business Funding" | "Both";
export type StepId = "contact" | "funding" | "credit" | "identity" | "income" | "business" | "debt" | "review";

export type FileCat =
  | "report" | "photoId" | "ssn" | "proofAddress"
  | "payStubs" | "personalBank" | "personalTax" | "personalOther"
  | "bizBankStatements" | "bizTax" | "bizPL" | "bizOther";

export interface UploadedFile { id: string; fileName: string; size: number; url: string; uploadedAt: string }

export interface Debt { creditor: string; type: string; balance?: number; payment?: number; freq: string }

export interface AppValues {
  firstName: string; lastName: string; address1: string; city: string; state: string; zip: string; phone: string; email: string;
  smsConsent: boolean; emailConsent: boolean; marketingConsent: boolean;
  fundingType: "" | FundingType;
  personalAmount?: number; personalPurposes: string[]; personalPurposeOther: string; personalTimeline: string;
  businessAmount?: number; businessPurposes: string[]; businessPurposeOther: string; businessTimeline: string;
  exScore?: number; tuScore?: number; eqScore?: number; manualCreditReview: boolean; manualCreditReason: string; creditAuthorization: boolean; creditAuthorizedAt?: string;
  files: Partial<Record<FileCat, UploadedFile[]>>;
  grossMonthlyIncome?: number; incomeSource: string; personalProof: string[]; personalOtherDesc: string;
  bizName: string; bizAddress1: string; bizCity: string; bizState: string; bizZip: string; entityType: string;
  industry: string; industryOther: string; bizStart: string; ownership?: number; monthlyRevenue?: number; annualRevenue?: number;
  bizProof: string[]; bizOtherDesc: string; bankName: string; bankType: string; stmtFirst: string; stmtLast: string;
  startupReview: boolean; startupReason: string;
  hasDebt: "" | "Yes" | "No"; totalDebt?: number; debts: Debt[];
  authorizationAccepted: boolean; signatureName: string; signatureAdopted: boolean;
}

export const emptyValues = (): AppValues => ({
  firstName: "", lastName: "", address1: "", city: "", state: "", zip: "", phone: "", email: "",
  smsConsent: false, emailConsent: false, marketingConsent: false, fundingType: "",
  personalPurposes: [], personalPurposeOther: "", personalTimeline: "",
  businessPurposes: [], businessPurposeOther: "", businessTimeline: "",
  manualCreditReview: false, manualCreditReason: "", creditAuthorization: false, files: {},
  incomeSource: "", personalProof: [], personalOtherDesc: "",
  bizName: "", bizAddress1: "", bizCity: "", bizState: "", bizZip: "", entityType: "", industry: "", industryOther: "", bizStart: "",
  bizProof: [], bizOtherDesc: "", bankName: "", bankType: "", stmtFirst: "", stmtLast: "", startupReview: false, startupReason: "",
  hasDebt: "", debts: [], authorizationAccepted: false, signatureName: "", signatureAdopted: false,
});

export interface Draft {
  applicationId: string;
  revision: number;
  lastStep: StepId;
  values: AppValues;
  status: "Started" | "Submitted";
  clientId?: string;
}
