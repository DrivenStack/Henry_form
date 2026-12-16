import { PERSONAL_PURPOSES, BUSINESS_PURPOSES, TIMELINES, BANK_TYPES, INCOME_SOURCES, ENTITY_TYPES, PERSONAL_PROOF, BUSINESS_PROOF } from "../../content/options";

/** Single source of truth for GHL custom fields. Names are internal (clients never see them). */
export type DataType =
  | "TEXT" | "LARGE_TEXT" | "NUMERICAL" | "MONETORY" | "DATE" | "CHECKBOX"
  | "RADIO" | "SINGLE_OPTIONS" | "MULTIPLE_OPTIONS" | "FILE_UPLOAD";

export interface FieldDef {
  name: string;
  dataType: DataType;
  options?: readonly string[];
  acceptedFormats?: string;
  maxFileLimit?: number;
}

export const keyOf = (name: string) => "contact." + name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

const f = (name: string, dataType: DataType, extra: Partial<FieldDef> = {}): FieldDef => ({ name, dataType, ...extra });
const YN = ["Yes", "No"] as const;
const IMG = ".pdf,.jpg,.jpeg,.png";

export const FIELDS: FieldDef[] = [
  // consent + system
  f("YFF SMS Consent", "CHECKBOX", { options: ["I agree"] }),
  f("YFF Email Consent", "CHECKBOX", { options: ["I agree"] }),
  f("YFF Marketing Consent", "CHECKBOX", { options: ["I agree"] }),
  f("YFF Consent Timestamp", "TEXT"), f("YFF Consent Text Version", "TEXT"),
  f("YFF Application ID", "TEXT"), f("YFF Application Status", "SINGLE_OPTIONS", { options: ["Started", "Submitted"] }),
  f("YFF Draft JSON", "LARGE_TEXT"), f("YFF Last Step", "TEXT"), f("YFF Resume Link", "TEXT"), f("YFF Submitted At", "TEXT"),
  f("YFF Documents Index", "LARGE_TEXT"),
  f("YFF Application PDF", "FILE_UPLOAD", { acceptedFormats: ".pdf", maxFileLimit: 1 }),
  // request
  f("YFF Funding Type", "RADIO", { options: ["Personal Funding", "Business Funding", "Both"] }),
  f("YFF Personal Amount", "MONETORY"), f("YFF Personal Purposes", "MULTIPLE_OPTIONS", { options: PERSONAL_PURPOSES }),
  f("YFF Personal Purpose Other", "LARGE_TEXT"), f("YFF Personal Timeline", "SINGLE_OPTIONS", { options: TIMELINES }),
  f("YFF Business Amount", "MONETORY"), f("YFF Business Purposes", "MULTIPLE_OPTIONS", { options: BUSINESS_PURPOSES }),
  f("YFF Business Purpose Other", "LARGE_TEXT"), f("YFF Business Timeline", "SINGLE_OPTIONS", { options: TIMELINES }),
  // credit
  f("YFF MyScoreIQ Report", "FILE_UPLOAD", { acceptedFormats: ".pdf", maxFileLimit: 1 }),
  f("YFF Experian FICO", "NUMERICAL"), f("YFF Equifax FICO", "NUMERICAL"), f("YFF TransUnion FICO", "NUMERICAL"),
  f("YFF Credit Review Authorization", "CHECKBOX", { options: ["I authorize"] }),
  f("YFF Credit Authorized At", "TEXT"),
  f("YFF Manual Credit Review", "RADIO", { options: YN }), f("YFF Manual Credit Review Reason", "LARGE_TEXT"),
  // identity
  f("YFF Photo ID", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 1 }),
  f("YFF SSN Card", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 1 }),
  f("YFF Proof of Address", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 1 }),
  // personal
  f("YFF Gross Monthly Income", "MONETORY"), f("YFF Income Source", "SINGLE_OPTIONS", { options: INCOME_SOURCES }),
  f("YFF Personal Proof Types", "MULTIPLE_OPTIONS", { options: PERSONAL_PROOF }),
  f("YFF Personal Pay Stubs", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 24 }),
  f("YFF Personal Bank Statements", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 24 }),
  f("YFF Personal Tax Returns", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 24 }),
  f("YFF Personal Other Proof", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 24 }),
  f("YFF Personal Other Proof Description", "TEXT"),
  // business
  f("YFF Business Address", "TEXT"), f("YFF Business City", "TEXT"), f("YFF Business State", "TEXT"), f("YFF Business ZIP", "TEXT"),
  f("YFF Entity Type", "SINGLE_OPTIONS", { options: ENTITY_TYPES }), f("YFF Industry", "TEXT"), f("YFF Business Start Date", "DATE"),
  f("YFF Ownership Percent", "NUMERICAL"), f("YFF Monthly Revenue", "MONETORY"), f("YFF Annual Gross Revenue", "MONETORY"),
  f("YFF Business Proof Types", "MULTIPLE_OPTIONS", { options: BUSINESS_PROOF }),
  f("YFF Business Tax Returns", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 24 }),
  f("YFF Business Profit and Loss", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 24 }),
  f("YFF Business Other Proof", "FILE_UPLOAD", { acceptedFormats: IMG, maxFileLimit: 24 }),
  f("YFF Business Other Proof Description", "TEXT"),
  f("YFF Business Bank Name", "TEXT"), f("YFF Business Bank Type", "SINGLE_OPTIONS", { options: BANK_TYPES }),
  f("YFF Business Bank Statements", "FILE_UPLOAD", { acceptedFormats: ".pdf", maxFileLimit: 24 }),
  f("YFF Statements First Month", "TEXT"), f("YFF Statements Last Month", "TEXT"), f("YFF Statement Months", "NUMERICAL"),
  f("YFF Startup Review", "RADIO", { options: YN }), f("YFF Startup Review Reason", "LARGE_TEXT"),
  // debt
  f("YFF Has Business Debts", "RADIO", { options: YN }), f("YFF Total Business Debt", "MONETORY"),
  f("YFF Business Debts Detail", "LARGE_TEXT"), f("YFF Debt Balance Sum", "MONETORY"),
  f("YFF Debt Est Monthly Payment", "MONETORY"), f("YFF Debt Discrepancy", "RADIO", { options: YN }),
  // signature
  f("YFF Review Authorization", "CHECKBOX", { options: ["I authorize"] }), f("YFF Signature Name", "TEXT"),
  f("YFF Signature Adopted", "CHECKBOX", { options: ["I adopt"] }), f("YFF Signed At", "TEXT"), f("YFF Signature Audit", "LARGE_TEXT"),
  // team verification
  f("YFF Report Status", "SINGLE_OPTIONS", { options: ["Pending", "Verified", "Needs correction"] }),
  f("YFF Report Checked By", "TEXT"), f("YFF Report Notes", "LARGE_TEXT"),
  f("YFF Revenue Verified", "SINGLE_OPTIONS", { options: ["Not yet", "Yes"] }),
  f("YFF Statements Verified", "SINGLE_OPTIONS", { options: ["Not yet", "Yes"] }),
  f("YFF Bank Corrected Type", "SINGLE_OPTIONS", { options: BANK_TYPES }),
  // screening
  f("YFF Lowest FICO", "NUMERICAL"),
  f("YFF Score Band", "SINGLE_OPTIONS", { options: ["All 680 or higher", "All below 680", "Mixed", "Missing"] }),
  f("YFF Bureau Scores", "LARGE_TEXT"),
  f("YFF Route Personal", "SINGLE_OPTIONS", { options: ["Personal funding review", "Credit repair referral", "Henry review", "Not requested"] }),
  f("YFF Route CDFI", "SINGLE_OPTIONS", { options: ["CDFI review", "Not a match"] }),
  f("YFF Route MCA", "SINGLE_OPTIONS", { options: ["May qualify", "Not a match", "Not requested"] }),
  f("YFF Route Alt Lending", "SINGLE_OPTIONS", { options: ["May qualify", "Team confirm", "Not a match", "Not requested"] }),
  f("YFF Send Referral", "RADIO", { options: YN }), f("YFF Needs Review", "RADIO", { options: YN }),
  f("YFF Review Flags", "LARGE_TEXT"), f("YFF Follow Ups", "LARGE_TEXT"), f("YFF Review Summary", "LARGE_TEXT"),
  f("YFF Months in Business", "NUMERICAL"), f("YFF Bank System Type", "TEXT"), f("YFF Business Stage", "TEXT"),
  f("YFF Screened At", "TEXT"),
];

export const FIELD_BY_NAME = new Map(FIELDS.map((x) => [x.name, x]));

export const TAGS = {
  started: "yff app started", submitted: "yff app submitted", personal: "yff personal", business: "yff business",
  docsComplete: "yff docs complete", docsPending: "yff docs pending", manualCredit: "yff manual credit review",
  startup: "yff startup review", screened: "yff screened", routePersonal: "yff route personal funding",
  routeRepair: "yff route credit repair", routeCdfi: "yff route cdfi", routeMca: "yff route mca",
  routeAlt: "yff route alt lending", altConfirm: "yff alt team confirm", needsReview: "yff needs review",
  resume: "yff resume link requested",
} as const;

export const PIPELINES = { personal: "YFF Personal Funding", business: "YFF Business Funding" } as const;
export const STAGES = {
  started: "Application Started",
  pendingVerification: "Pending Report Verification",
  waiting: "Waiting on Documents",
  ready: "All Docs Received – Ready for Funding",
} as const;
