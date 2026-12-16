# GoHighLevel manual setup checklist

The app writes everything to GHL through the API. These items cannot be done by the API, so set them up by hand.

## 0. Environment values (`.env`, never committed)
- `ghl_token` is already set (Private Integration Token).
- **`GHL_LOCATION_ID` is still needed.** Find it in GHL under Settings, Business Profile (or in the sub-account URL).
- `GHL_WEBHOOK_SECRET` and `RESUME_TOKEN_SECRET`: long random strings (for example `openssl rand -hex 32`).
- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_PRIVACY_POLICY_URL`, `NEXT_PUBLIC_TERMS_URL`.
- `GHL_MODE=live` in production (`mock` for local testing, `dry-run` to log writes without sending).

## 1. Private Integration scopes
Run `npm run ghl:smoke`. A 401 or 403 on a line means that scope is missing. Expected scopes: contacts read/write,
opportunities read/write, locations read, custom fields read/write, custom values read, forms write (file uploads), and notes if listed separately.
Note: with only the token (no location ID) the smoke test could only confirm the token authenticates (HTTP 422 "locationId is required").

## 2. Duplicate contacts
Settings, Business Profile, **Allow Duplicate Contact: OFF** (the upsert follows this setting).

## 3. Custom fields
Run `GHL_MODE=dry-run npm run ghl:setup` first, review the table, then `npm run ghl:setup`. It reuses existing fields and only creates missing ones.

## 4. Pipelines
(Fallback: if the two dedicated pipelines do not exist, the app uses a single pipeline named "YFF Funding Applications" (override with `GHL_FALLBACK_PIPELINE`). A Both client then gets one combined opportunity instead of two.)
Create **YFF Personal Funding** and **YFF Business Funding**, each with these stages (exact names):
Application Started, Pending Report Verification, Report Needs Correction, Waiting on Documents, All Docs Received – Ready for Funding,
Henry Review, Submitted to Funding Partner, Funded, Closed Not Funded.

## 5. Custom Values (rule settings, all optional; defaults apply when missing)
YFF Personal Min FICO (680), YFF CDFI Below FICO (680), YFF Alt Min FICO (500), YFF MCA Min Revenue (8000), YFF Alt Min Revenue (8000),
YFF Alt Min Months (4), YFF Review Under Months (12), YFF Banks Major / Regional / Credit Union / Community / Fintech (comma separated, lowercase; Community defaults to empty),
YFF Alt Accepted Types ("major, regional, credit union"), YFF Alt Extra Accepted Banks, YFF Alt Blocked Banks (`none` = empty).

## 6. Workflows
- **Resume link:** tag `yff resume link requested` → email with `{{contact.yff_resume_link}}` → remove the tag.
- **Unfinished application reminders:** tag `yff app started` → wait 3 days → email (SMS after A2P approval) linking to `/apply/resume` → wait 4 days → reminder 2 → wait 23 days → final reminder. Goal: tag `yff app submitted` added → end.
- **Document reminders:** tag `yff docs pending`, same timing. Goal: tag `yff docs complete`.
- **Report verification:** trigger Contact Changed on YFF Report Status. If **Verified** → Webhook POST to `{SITE_URL}/api/ghl/screening` with header `x-yff-secret: <GHL_WEBHOOK_SECRET>` and the contact ID in the body (`contact_id`). To re-run on purpose, add `?force=true`.
  If **Needs correction** → email the client asking for a complete report and move the opportunities to Report Needs Correction.
- **Credit repair referral:** tag `yff route credit repair` → if contact has tag `yff referral sent`, end → send the approved email (and SMS after A2P) → add tag `yff referral sent`. For Funding Type = Both use the version with "Your business funding request is being reviewed separately."
- **Team notifications:** tags `yff app submitted` and `yff needs review` → internal notification and task.

### Approved referral texts
**Email subject:** Your next step for personal funding

Hi {{contact.first_name}},
We reviewed your MyScoreIQ report. Your Experian, Equifax, and TransUnion FICO scores are each below 680. Your Financial Funding requires a score of 680 or higher with each bureau to move your personal funding request forward.
Your next step is to enroll in credit repair with My Credit Results. Once you enroll and authorize the team to begin, they can review your report with you, help dispute inaccurate or outdated information, and identify steps to strengthen your credit profile. Please keep your existing MyScoreIQ membership active during this process.
Enroll in credit repair with My Credit Results: https://mycreditresults.com/
Once all three scores reach 680 or higher, we can review your personal funding request again. Final approval depends on the lender.
Thank you,
Your Financial Funding

**SMS:** Hi {{contact.first_name}}, this is Your Financial Funding. All three of your FICO scores are below our 680 minimum for personal funding review. Your next step is to enroll in credit repair at https://mycreditresults.com/. Once all three scores reach 680 or higher, we can review your personal funding request again.

For Both: add "Your business funding request is being reviewed separately." before the email signature and at the end of the SMS.

## 7. A2P 10DLC
Keep SMS steps off until the Brand, the Campaign and the number show approved / A2P Verified.
