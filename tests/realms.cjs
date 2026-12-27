const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const game = createGame(18);
game.key("2");
game.key("Enter");
for (let wave = 1; wave <= 15; wave++) {
  game.run("beginWave(" + wave + ")");
  assert.equal(game.run("game.realmIndex"), Math.floor((wave - 1) / 3));
  assert.ok(game.run("game.enemies.length") > 0);
}
assert.equal(game.run("isFinalEncounter()"), true);
game.key("p");
const endless = createGame();
endless.key("3");
endless.key("Enter");
endless.run("beginWave(21)");
assert.equal(endless.run("game.realmIndex"), 0);
assert.equal(endless.run("isFinalEncounter()"), false);
assert.equal(endless.run("scoreKey()"), "soulbound-endless-highscore");
const classic = createGame();
classic.key("Enter");
assert.equal(classic.run("game.realmIndex"), -1);
assert.equal(classic.run("scoreKey()"), "soulbound-highscore");
console.log("Realm routing checks passed.");
