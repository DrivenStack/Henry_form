# YourFinancialFunding.com funding application

Next.js (App Router) + TypeScript + Tailwind. GoHighLevel (GHL) is the system of record. The GHL token is used server side only.

## Run
```
npm install
cp .env.example .env     # then fill in values; ghl_token is already in .env
npm run dev              # http://localhost:3000
```
`GHL_MODE=mock` runs against an in-memory fake (no network). `GHL_MODE=dry-run` reads from GHL but only logs writes.

## Scripts
- `npm run ghl:smoke` status codes for each GHL read endpoint
- `npm run ghl:setup` create missing custom fields (use `GHL_MODE=dry-run` first)
- `npm test` unit tests (screening rules, schemas, helpers)
- `npm run test:e2e` Playwright against the mock (builds and starts the app on port 3100)
- `npm run lint`, `npm run build`

## Deploy
Set the env vars from `.env.example` on the host, `GHL_MODE=live`, then `npm run build && npm start`. Follow `docs/GHL_SETUP.md` for the manual GHL work. See `docs/COMPLIANCE_NOTES.md` and `docs/LIMITATIONS.md`.

## Layout
`app/` pages and API routes · `components/` UI · `lib/ghl/` GHL client, mock, fields · `lib/app/` schemas, pathway rules, services, PDF · `lib/screening/engine.ts` pure rules · `content/` editable option lists and legal text.
