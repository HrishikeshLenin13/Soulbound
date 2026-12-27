const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run("readGamepad(null)"), null);
assert.equal(run("readGamepad({getGamepads() { throw Error() }})"), null);
assert.equal(run("readGamepad({getGamepads: () => [null, {connected: true, mapping: ''}]})"), null);
assert.equal(run(`(() => {
  const pad = {index: 2, connected: true, mapping: "standard", axes: [1, 1, NaN, -2],
    buttons: [{pressed: true}, null]};
  const state = readGamepad({getGamepads: () => [null, pad]});
  return state.index === 2 && Math.abs(Math.hypot(state.move.x, state.move.y) - 1) < 1e-9 &&
    state.aim.x === 0 && state.aim.y === -1 && state.buttons[0] && !state.buttons[1];
})()`), true);
assert.equal(run(`(() => {
  const center = filterStick(0.1, 0.1);
  const edge = filterStick(0.18001, 0);
  const diagonal = filterStick(1, 1);
  const full = filterStick(0, -1);
  return center.x === 0 && center.y === 0 && edge.x > 0 && edge.x < 0.001 &&
    Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-9 && full.y === -1;
})()`), true);
console.log("Gamepad adapter and dead-zone checks passed.");
const active = createGame();
active.run("resetRun(); game.player.energy = 100; game.player.level = 3; game.rewardedLevel = 3");
function poll(buttons, axes = [0.6, 0, 0, -1]) {
  active.run(`updateController({getGamepads: () => [{index: 0, connected: true, mapping: "standard",
    axes: ${JSON.stringify(axes)}, buttons: ${JSON.stringify(buttons)}.map(pressed => ({pressed}))}]})`);
}
poll([true, false, true, false, false, true]);
assert.equal(active.run("game.projectiles.length > 0 && game.player.energy < 80 && controller.attack"), true);
const count = active.run("game.projectiles.length");
poll([true, false, true, false, false, true]);
assert.equal(active.run("game.projectiles.length"), count);
const oldX = active.run("game.player.x");
active.run("updatePlaying(1 / 60)");
assert.ok(active.run("game.player.x") > oldX);
poll([]);
poll([false, true, false, true]);
assert.equal(active.run("game.player.dashTimer > 0 && game.player.bladeStage === 'Awakened Blade'"), true);
active.run("game.mode = 'title'; clearController()");
poll(Array(16).fill(false));
const press = index => { poll([]); const b = []; b[index] = true; poll(b); };
press(15);
assert.equal(active.run("game.runType"), "adventure");
press(3);
assert.equal(active.run("game.mode"), "settings");
press(13);
assert.equal(active.run("controller.selection"), 1);
const ambience = active.run("settings.ambience");
press(15);
assert.ok(active.run("settings.ambience") > ambience);
press(1);
press(0);
assert.equal(active.run("game.mode"), "playing");
active.run("game.mode = 'upgrade'; game.choices = chooseUpgrades()");
press(13);
press(0);
assert.equal(active.run("game.mode"), "playing");
active.run("game.mode = 'playing'; controller.attack = true");
active.run("updateController(null)");
assert.equal(active.run("game.mode === 'paused' && !controller.attack && controller.move === null"), true);
poll([true]);
assert.equal(active.run("game.mode"), "paused");
poll([]);
press(0);
assert.equal(active.run("game.mode"), "playing");
assert.equal(active.run("inputMethod"), "controller");
active.key("p");
assert.equal(active.run("inputMethod"), "keyboard");
