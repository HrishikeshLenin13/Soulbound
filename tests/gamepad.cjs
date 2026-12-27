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
console.log("Gamepad adapter checks passed.");
