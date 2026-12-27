const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run("bossPreview(null)"), "");
for (let i = 0; i < 6; i++) {
  assert.equal(run(`(() => {
    const boss = createRealmBoss(${i}, 100, 100, 3);
    const preview = bossPreview(boss);
    return preview.split("  ·  ").length === 4 && !preview.includes("undefined");
  })()`), true);
}
console.log("Boss preview checks passed.");
