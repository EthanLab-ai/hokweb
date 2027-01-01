// Unified sync entry: refreshes both data sources in order.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const steps = ["sync-camp.mjs", "sync-hokstats.mjs"];

for (const step of steps) {
  console.log(`\n=== ${step} ===`);
  const res = spawnSync(process.execPath, [join(here, step)], { stdio: "inherit" });
  if (res.status !== 0) {
    console.error(`[sync] ${step} failed with exit code ${res.status}`);
    process.exit(res.status ?? 1);
  }
}

console.log("\n[sync] all sources updated.");
