// Runs vitest from the canonical-case path (Windows "e:" vs "E:" otherwise breaks suite tracking).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
const cwd = fs.realpathSync.native(process.cwd());
const r = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(r.status ?? 1);
