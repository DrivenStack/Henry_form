# Items for Henry's legal review

All client-facing legal text lives in `content/legal.ts` with a version id (`LEGAL_VERSION`). The version a client saw is stored in the signature audit.

1. **Combined SMS and email consent.** Henry asked for a single required checkbox covering both. US A2P 10DLC rules generally expect SMS consent to be optional when the phone number is required, so counsel should confirm this is acceptable. The SMS disclosures (frequency, rates, STOP/HELP) appear beneath the box.
2. **Application Review Authorization text** (names My Credit Results LLC, says it is not a lender application and no hard inquiry without separate authorization).
3. **E-signature statement** (ESIGN / UETA): the adoption sentence, the typed-name-as-signature mechanism, and the audit trail (name, authorization text and version, timestamp, IP, user agent, application ID).
4. **MyScoreIQ affiliate disclosure**: removed from the start page at the client's request. Confirm with counsel that no referral-fee disclosure is required.
5. **Privacy Policy and Terms links** (`NEXT_PUBLIC_PRIVACY_POLICY_URL`, `NEXT_PUBLIC_TERMS_URL`). The defaults point at placeholder pages and must be replaced.
6. **Data handling:** the draft JSON (which includes FICO scores, income and revenue) is stored in a GHL custom field; uploaded documents including a Social Security card copy are stored in GHL. Confirm retention and access policies. The app never asks for a full SSN, mother's maiden name, or MyScoreIQ credentials.
7. "Marketing consent" is stored separately and never gates anything.

## Credit report step: privacy statement and authorization
- The step shows: "Your information is securely stored in an encrypted portal ... will not be shared with any financial institutions ...". Please have counsel confirm this against how the business actually works. It can conflict with the Application Review Authorization, which says information may be submitted to a lender later with separate authorization.
- Facts to check before publishing the "encrypted portal" claim: traffic is HTTPS (Vercel). Data is stored in GoHighLevel (draft JSON, answers, uploaded files), so access and at-rest encryption are GHL's. Anyone with a GHL seat that can open the contact can see it. Uploaded file links are GHL-hosted URLs. The browser also keeps a copy of the draft (including FICO scores) in localStorage on the client's device until submission.
- New required "credit review authorization" checkbox (text in content/legal.ts), stored in the GHL field "YFF Credit Review Authorization".
