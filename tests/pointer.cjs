const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  canvas.getBoundingClientRect = () => ({left: 20, top: 30, width: 480, height: 270});
  updateMousePosition({clientX: 140, clientY: 165});
  if (mouse.x !== 240 || mouse.y !== 270) return false;
  canvas.getBoundingClientRect = () => ({left: 0, top: 0, width: 0, height: 0});
  updateMousePosition({clientX: 3, clientY: 3});
  return mouse.x === 240 && mouse.y === 270;
})()`), true);
console.log("Pointer mapping checks passed.");
