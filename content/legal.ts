/**
 * All consent, authorization and signature texts live here with a version id.
 * The version ids are recorded in the audit trail. Needs legal review (docs/COMPLIANCE_NOTES.md).
 */
export const LEGAL_VERSION = "2026-12-15.1";

export const LEGAL = {
  version: LEGAL_VERSION,
  smsConsent:
    "I agree to receive text messages from My Credit Results LLC (YourFinancialFunding.com) regarding my funding application. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help.",
  emailConsent:
    "I agree to receive emails from My Credit Results LLC (YourFinancialFunding.com) regarding my funding application.",
  marketingConsent: "I would also like to receive news and offers.",
  authorization:
    "I authorize My Credit Results LLC, operating YourFinancialFunding.com, to review the information and documents I have provided, including my MyScoreIQ credit report, to evaluate potential funding options. I understand this is not an application to any lender. My information will not be submitted to a lender, and no hard credit inquiry will be made, without my separate authorization.",
  signatureAck:
    "I adopt the signature displayed above as my electronic signature, and I agree it has the same effect as my handwritten signature.",
  affiliateDisclosure: "YourFinancialFunding.com may receive a referral fee if you enroll through this link.",
} as const;

export const MYSCOREIQ_URL = "https://member.myscoreiq.com/industry-score-max.aspx?offercode=432141Y9";

export const flags = {
  requireSms: (process.env.NEXT_PUBLIC_REQUIRE_SMS_CONSENT ?? "false") === "true",
  requireEmail: (process.env.NEXT_PUBLIC_REQUIRE_EMAIL_CONSENT ?? "true") === "true",
};

export const LINKS = {
  privacy: process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL || "https://mycreditresults.com/privacy-policy",
  terms: process.env.NEXT_PUBLIC_TERMS_URL || "https://mycreditresults.com/terms",
};
