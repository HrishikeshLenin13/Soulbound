// Run deterministic regressions. Add --browsers for the local Chrome smoke test.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const directory = __dirname;
const excluded = new Set(["capture-release.cjs", "spirit-seeds.cjs", "spirit-benchmark.cjs", "capture-spirit-war.cjs", "harness.cjs", "living-stress.cjs", "living-simulate.cjs", "simulate.cjs", "benchmark.cjs", "cross-browser.cjs",
  "browser-smoke.cjs", "expedition-seeds.cjs", "raid-simulate.cjs", "capture-demo.cjs", "capture-armory.cjs", "formation-benchmark.cjs", "awakening-simulate.cjs", "frame-profile.cjs", "dungeon-simulate.cjs", "run-all.cjs"]);
const files = fs.readdirSync(directory).filter(name => name.endsWith(".cjs") && !excluded.has(name)).sort();
if (process.argv.includes("--browsers")) files.push("browser-smoke.cjs");
for (const file of files) {
  const result = spawnSync(process.execPath, [path.join(directory, file)], {stdio: "inherit"});
  if (result.error || result.status !== 0) {
    console.error("Failed:", file, result.error?.message || "");
    process.exit(1);
  }
}
console.log("Passed " + files.length + " regression suites.");
