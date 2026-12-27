const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  const shot = {owner: "enemy", life: 2, x: -20, y: 100, vx: 100, vy: 0};
  const marker = threatIndicator(shot, 960, 540);
  return marker.x === 16 && marker.y === 100 &&
    !threatIndicator({...shot, vx: -100}, 960, 540) &&
    !threatIndicator({...shot, owner: "player"}, 960, 540) &&
    !threatIndicator({...shot, x: 10}, 960, 540);
})()`), true);
console.log("Threat indicator checks passed.");
