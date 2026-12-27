const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const g = createGame();
g.storage.set("soulbound-profile-v1", JSON.stringify({runs: 3, realms: [0, 0, -1, "1"], bosses: ["Judge", null], cosmetic: 1}));
assert.equal(g.run(`(() => {
  const p = readProfile(); saveProfile(p);
  return p.version === 2 && p.runs === 3 && p.realms.length === 1 && p.bosses.length === 1 && p.cosmetic === 1;
})()`), true);
g.storage.set("soulbound-profile-v1", "{broken");
assert.equal(g.run("readProfile().runs"), 0);
g.storage.set("soulbound-profile-v1", JSON.stringify({version: 9, runs: 4, futureField: "keep"}));
g.run("saveProfile(readProfile())");
const saved = JSON.parse(g.storage.get("soulbound-profile-v1"));
assert.equal(saved.version, 9);
assert.equal(saved.futureField, "keep");
assert.equal(saved.runs, 4);
console.log("Profile migration checks passed.");
