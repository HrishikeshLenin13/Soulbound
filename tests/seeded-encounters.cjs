const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
function encounter(seed) {
  return run(`(() => {
    game.runType = "adventure"; resetRun(${seed}); beginWave(2);
    return JSON.stringify(game.enemies.map(e => [e.variant, e.x, e.y]));
  })()`);
}
assert.equal(encounter(42), encounter(42));
assert.notEqual(encounter(42), encounter(43));
console.log("Seeded encounter checks passed.");
