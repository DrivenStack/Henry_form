/* Creates missing custom fields only. Never deletes or renames. Run: npm run ghl:setup (honors GHL_MODE). */
import { config } from "dotenv";
config({ quiet: true });
import { getGhl } from "../lib/ghl/api";
import { FIELDS, keyOf } from "../lib/ghl/fields";

(async () => {
  const ghl = getGhl();
  const existing = await ghl.listCustomFields();
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const rows: { name: string; key: string; id: string; status: string }[] = [];
  for (const d of FIELDS) {
    const hit = existing.find((e) => norm(e.name) === norm(d.name) || norm(e.fieldKey.replace(/^contact\./, "")) === norm(keyOf(d.name).replace(/^contact\./, "")));
    if (hit) { rows.push({ name: d.name, key: hit.fieldKey, id: hit.id, status: "existing" }); continue; }
    const c = await ghl.createCustomField(d);
    rows.push({ name: d.name, key: c.fieldKey ?? keyOf(d.name), id: c.id, status: process.env.GHL_MODE === "dry-run" ? "would create" : "created" });
  }
  // Fields whose option lists changed after they were first created: bring GHL in line with the app.
  const SYNC = ["YFF Business Bank Type", "YFF Bank Corrected Type"];
  for (const name of SYNC) {
    const row = rows.find((r) => r.name === name);
    const def = FIELDS.find((d) => d.name === name);
    if (row && def && row.status === "existing") { await ghl.updateFieldOptions(row.id, def); row.status = "existing (options synced)"; }
  }
  console.table(rows);
  console.log(`${rows.filter((r) => r.status === "existing").length} existing, ${rows.length - rows.filter((r) => r.status === "existing").length} to create/created.`);
})().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
