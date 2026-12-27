const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  game.runType = "endless"; resetRun(456);
  const seen = new Set();
  for (let wave = 1; wave <= 100; wave++) {
    beginWave(wave);
    seen.add(game.realmIndex);
    if (!game.enemies.length || game.enemies.length > 24) return false;
    for (const e of game.enemies) {
      if (![e.x, e.y, e.health, e.speed].every(Number.isFinite) ||
        e.x < 0 || e.y < 0 || e.x > canvas.width || e.y > canvas.height) return false;
    }
  }
  const low = createRealmEnemy("thorn", 0, 0, 45);
  const high = createRealmEnemy("thorn", 0, 0, 1000);
  return seen.size === 5 && low.health === high.health && low.speed === high.speed &&
    composeEncounter(REALMS[0], 100).budget > composeEncounter(REALMS[0], 1).budget;
})()`), true);
console.log("Endless cycle and scaling checks passed.");
