# Known limitations and decisions

- **Live GHL not yet exercised.** `GHL_LOCATION_ID` was not available, so only the token's authentication was confirmed. Everything else was tested against the in-memory mock (`GHL_MODE=mock`). Before launch, run `npm run ghl:smoke`, `npm run ghl:setup` (dry-run first), then one live test contact and read it back. The prompt asks to confirm that checkbox, multi-option, date, monetary and file values land correctly; the value shapes in `lib/app/mapper.ts` follow GHL's documented format but are unverified live.
- **Upload response shape and `acceptedFormat`/`maxNumberOfFiles` field-creation parameter names** are written from the documented API; verify with the first live upload and setup run.
- **Opportunities are created when the funding type is chosen (step 2)**, not at step 1, because the pipeline depends on the pathway.
- **Removing an uploaded file** removes it from the application and the documents index. GHL may keep the stored file.
- **Signature font in the PDF** uses a built-in italic serif font (pdf-lib cannot embed a web font without bundling a font file). The on-screen signature uses Dancing Script.
- **Address autocomplete (Google Places) is not implemented**; address fields are plain inputs. `GOOGLE_PLACES_API_KEY` is reserved.
- **Rate limiting and the submit lock are in memory** per server instance. On a multi-instance host, back them with a shared store (and move the double-submit lock to a distributed lock). The idempotency itself also relies on the contact's stored Application Status.
- **Business bank statement "Remove"/"Replace"** only affect the draft; the earlier upload stays attached to the contact field in GHL.
- `docs/reference/screening.js` is a pointer, not the full original reference script; the full rules are ported and tested in `lib/screening/engine.ts`.
- On Windows, vitest must be launched from the canonical drive-letter case; `npm test` handles this via `scripts/run-vitest.mjs`.
- Playwright uses the installed Google Chrome (`channel: chrome`); set `PW_CHANNEL=msedge` to use Edge. The bundled Chromium headless shell failed to launch on the development machine.

- **Device download instructions** in content/creditGuide.ts are generic "save the page as PDF" steps written as a starting point. Replace them with Henry's own text. The "Open MyScoreIQ" button points at https://member.myscoreiq.com/ (change MYSCOREIQ_LOGIN_URL if there is a direct login URL).
- **Future MyScoreIQ API:** the credit step is isolated in components/wizard/CreditGuide.tsx plus the upload field, so an API pull can replace them without touching other steps. The report, scores and authorization fields already map to GHL fields.
- **Community Bank** has no default bank-name list and is not in the default "Alt Accepted Types" (major, regional, credit union), so a Community Bank currently screens as Not a match for Alternative Lending. Add "community" to the YFF Alt Accepted Types custom value if the partner accepts them.
