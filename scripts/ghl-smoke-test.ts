/* Calls each read endpoint once and prints status codes only. Run: npm run ghl:smoke */
import { config } from "dotenv";
config({ quiet: true });

const BASE = "https://services.leadconnectorhq.com";
const token = process.env.ghl_token || process.env.GHL_TOKEN || "";
const loc = process.env.GHL_LOCATION_ID || "";

async function hit(label: string, path: string) {
  try {
    const r = await fetch(BASE + path, {
      headers: { Authorization: `Bearer ${token}`, Version: "2021-07-28", Accept: "application/json" },
    });
    console.log(`${String(r.status).padEnd(4)} ${label}`);
    return r.status;
  } catch {
    console.log(`ERR  ${label} (network)`);
    return 0;
  }
}

(async () => {
  if (!token) return console.log("No token found (ghl_token).");
  if (!loc) console.log("GHL_LOCATION_ID is not set: location-scoped calls will be skipped.");
  const codes: number[] = [];
  if (loc) {
    codes.push(await hit("custom fields (locations/customFields.readonly)", `/locations/${loc}/customFields`));
    codes.push(await hit("custom values (locations/customValues.readonly)", `/locations/${loc}/customValues`));
    codes.push(await hit("pipelines (opportunities.readonly)", `/opportunities/pipelines?locationId=${loc}`));
    codes.push(await hit("contacts search (contacts.readonly)", `/contacts/?locationId=${loc}&limit=1`));
    codes.push(await hit("location (locations.readonly)", `/locations/${loc}`));
  }
  if (codes.some((c) => c === 401 || c === 403))
    console.log("\n401/403 seen: add the PIT scopes named in the labels above (plus write scopes for contacts, opportunities, custom fields, forms/media).");
})();
