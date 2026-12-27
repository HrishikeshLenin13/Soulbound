const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  for (let realm = 0; realm < 5; realm++) {
    const canvas = {width: 960, height: 540}, player = {x: 480, y: 270};
    const positions = wave => Array.from({length: 24}, (_, i) => encounterPosition(realm, wave, i, canvas, player));
    const first = positions(1), second = positions(2);
    if (JSON.stringify(first) === JSON.stringify(second)) return false;
    if ([...first, ...second].some(p => p.x < 36 || p.x > 924 || p.y < 36 || p.y > 504 ||
      Math.hypot(p.x - player.x, p.y - player.y) < 120)) return false;
  }
  return true;
})()`), true);
console.log("Realm formation checks passed.");
