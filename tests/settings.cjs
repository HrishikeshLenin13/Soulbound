const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");

const game = createGame();
const savedSettings = () => JSON.parse(game.storage.get("soulbound-settings"));

assert.equal(game.run("settings.volume"), 0.65);
assert.equal(game.run("settings.reducedMotion"), false);
game.key("o");
assert.equal(game.run("game.mode"), "settings");
game.key("ArrowRight");
game.key("m");
assert.ok(Math.abs(savedSettings().volume - 0.75) < 1e-9);
assert.equal(savedSettings().reducedMotion, true);

// Read through the same storage loader used at startup.
assert.ok(Math.abs(game.run("readSettings().volume") - 0.75) < 1e-9);
assert.equal(game.run("readSettings().reducedMotion"), true);
game.key("m", true);
assert.equal(savedSettings().reducedMotion, true);
game.key("ArrowLeft");
game.key("m");
assert.ok(Math.abs(game.run("readSettings().volume") - 0.65) < 1e-9);
assert.equal(game.run("readSettings().reducedMotion"), false);

for (let i = 0; i < 12; i++) game.key("ArrowLeft");
assert.equal(savedSettings().volume, 0);
for (let i = 0; i < 12; i++) game.key("ArrowRight");
assert.equal(savedSettings().volume, 1);

console.log("Settings persistence regression checks passed.");
