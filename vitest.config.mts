import { defineConfig } from "vitest/config";
import path from "node:path";
import fs from "node:fs";
// Windows drive-letter case ("e:" vs "E:") breaks vitest's suite tracking; normalise the root.
const root = fs.realpathSync.native(process.cwd());
process.chdir(root);
export default defineConfig({
  root,
  resolve: { alias: { "server-only": path.resolve(root, "tests/empty.ts") } },
  test: { include: ["tests/**/*.test.ts"] },
});
