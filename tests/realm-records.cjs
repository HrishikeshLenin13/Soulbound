const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const g = createGame();
assert.equal(g.run(`(() => {
  const p = readProfile();
  recordRealmResult(p, "classic", -1, 100, 2);
  recordRealmResult(p, "adventure", 0, 200, 3);
  recordRealmResult(p, "endless", 0, 150, 5);
  recordRealmResult(p, "adventure", 0, 180, 4);
  saveProfile(p);
  const q = readProfile().realmRecords;
  return q["classic:-1"].score === 100 && q["adventure:0"].score === 200 &&
    q["adventure:0"].wave === 4 && q["endless:0"].wave === 5;
})()`), true);
g.key("h"); g.key("ArrowRight"); g.key("ArrowDown");
assert.equal(g.run("game.mode === 'records' && game.recordMode === 1 && game.recordRealm === 1"), true);
g.key("Escape");
assert.equal(g.run("game.mode"), "title");
console.log("Realm record checks passed.");
