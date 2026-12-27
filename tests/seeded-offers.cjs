const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  resetRun(123);
  const first = chooseUpgrades().map(x => x.id).join();
  resetRun(123);
  const second = chooseUpgrades().map(x => x.id).join();
  game.player.upgrades.power = 5;
  const offers = chooseUpgrades();
  return first === second && new Set(offers.map(x => x.id)).size === offers.length &&
    offers.every(x => x.id !== "power" && (!x.requires || game.player.upgrades[x.requires]));
})()`), true);
console.log("Seeded blessing checks passed.");
