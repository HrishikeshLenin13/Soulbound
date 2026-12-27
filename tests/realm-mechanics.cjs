const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const game = createGame(9);
game.key("2");
game.key("Enter");

for (let realm = 0; realm < 5; realm++) {
  assert.equal(game.run(`(() => {
    const player = game.player;
    player.health = 50; player.energy = 20; player.invulnTimer = 0;
    player.slowTimer = 0;
    const state = { realmIndex: ${realm}, hazardTimer: 0,
      hazard: { x: player.x, y: player.y, radius: 40, timer: 0.5,
        active: true, hit: false } };
    updateRealmHazard(0.01, state, player, worldState());
    return [player.health, player.energy, player.slowTimer, state.hazard.hit];
  })()`)[3], true, "field activates in realm " + realm);
}
assert.equal(game.run("game.player.energy"), 35, "celestial field restores spirit");
assert.equal(game.run("game.player.health"), 50, "celestial field is beneficial");

assert.equal(game.run(`(() => {
  const player = game.player;
  for (const option of UPGRADE_OPTIONS) {
    if (!applyUpgrade(player, option)) return option.id;
  }
  return Object.keys(player.upgrades).length;
})()`), 36, "every blessing and prerequisite can be applied");

game.key("t"); // Return to title is available from pause or results.
game.key("p");
game.key("t");
assert.equal(game.run("game.mode"), "title");
console.log("Realm fields and all blessing checks passed.");
