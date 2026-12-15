/* Writes docs/sample-application.pdf from sample data. Run: npx tsx --conditions=react-server scripts/sample-pdf.ts */
import { writeFileSync } from "node:fs";
import { LEGAL } from "../content/legal";
import { buildApplicationPdf } from "../lib/app/pdf";
import { emptyValues } from "../lib/app/types";

const f = (n: string) => [{ id: n, fileName: n, size: 1, url: "u", uploadedAt: "t" }];
const v = {
  ...emptyValues(), firstName: "Sample", lastName: "Client", address1: "1 Main St", city: "Miami", state: "FL", zip: "33101", phone: "(305) 555-1234",
  email: "sample@example.com", emailConsent: true, fundingType: "Both" as const, personalAmount: 15000, personalPurposes: ["Medical Expenses"], personalTimeline: "As soon as possible",
  businessAmount: 80000, businessPurposes: ["Working Capital"], businessTimeline: "1 to 3 months", exScore: 675, tuScore: 690, eqScore: 705,
  files: { report: f("report.pdf"), photoId: f("id.png"), ssn: f("ssn.png"), proofAddress: f("bill.pdf"), bizBankStatements: f("jan-jun.pdf"), personalTax: f("tax.pdf") },
  grossMonthlyIncome: 5000, incomeSource: "Self Employment", personalProof: ["Tax returns"], bizName: "Acme LLC", bizAddress1: "9 Biz Rd", bizCity: "Tampa", bizState: "FL", bizZip: "33602",
  entityType: "LLC", industry: "Retail", bizStart: "2022-01", ownership: 100, monthlyRevenue: 12000, annualRevenue: 144000, bizProof: ["Bank statements"],
  bankName: "Chase", bankType: "Major or national bank", stmtFirst: "2026-01", stmtLast: "2026-06", hasDebt: "Yes" as const, totalDebt: 50000,
  debts: [{ creditor: "OnDeck", type: "Term loan", balance: 20000, payment: 100, freq: "Daily" }], signatureName: "Sample Client", authorizationAccepted: true, signatureAdopted: true,
};
buildApplicationPdf(v, { signedAt: new Date().toISOString(), ip: "203.0.113.5", userAgent: "Sample browser", applicationId: "sample-0000", authorization: LEGAL.authorization, signatureAck: LEGAL.signatureAck, version: LEGAL.version })
  .then((b) => { writeFileSync("docs/sample-application.pdf", b); console.log("wrote", b.length, "bytes"); });
