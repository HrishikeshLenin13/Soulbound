const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  for (let seed = 0; seed < 100; seed++) for (const realm of REALMS) {
    for (const wave of [1, 5, 15, 100]) {
      const result = composeEncounter(realm, wave, createSeededRandom(seed));
      if (!result.types.length || result.types.length > 24 || result.spent > result.budget ||
        result.types.some(type => !realm.enemies.includes(type)) ||
        result.types.reduce((sum, type) => sum + ENCOUNTER_COST[type], 0) !== result.spent) return false;
    }
  }
  return true;
})()`), true);
console.log("Encounter budgets passed across 2,000 cases.");
