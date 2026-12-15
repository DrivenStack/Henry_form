# Items for Henry's legal review

All client-facing legal text lives in `content/legal.ts` with a version id (`LEGAL_VERSION`). The version a client saw is stored in the signature audit.

1. **SMS consent wording, and whether it can be required.** Henry wants both consents required. US A2P 10DLC rules expect SMS consent to be optional when the phone number is required. The app ships with `NEXT_PUBLIC_REQUIRE_SMS_CONSENT=false` and `NEXT_PUBLIC_REQUIRE_EMAIL_CONSENT=true`. Flip the flags only after counsel agrees.
2. **Application Review Authorization text** (names My Credit Results LLC, says it is not a lender application and no hard inquiry without separate authorization).
3. **E-signature statement** (ESIGN / UETA): the adoption sentence, the typed-name-as-signature mechanism, and the audit trail (name, authorization text and version, timestamp, IP, user agent, application ID).
4. **MyScoreIQ affiliate disclosure**: removed from the start page at the client's request. Confirm with counsel that no referral-fee disclosure is required.
5. **Privacy Policy and Terms links** (`NEXT_PUBLIC_PRIVACY_POLICY_URL`, `NEXT_PUBLIC_TERMS_URL`). The defaults point at placeholder pages and must be replaced.
6. **Data handling:** the draft JSON (which includes FICO scores, income and revenue) is stored in a GHL custom field; uploaded documents including a Social Security card copy are stored in GHL. Confirm retention and access policies. The app never asks for a full SSN, mother's maiden name, or MyScoreIQ credentials.
7. "Marketing consent" is stored separately and never gates anything.
