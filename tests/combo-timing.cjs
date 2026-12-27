const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  const p = new Player(100, 100);
  const opening = swordAttack(p, 200, 100).timing;
  p.swing = null; p.attackTimer = 0; p.chainTimer = 0.3;
  const quick = swordAttack(p, 200, 100);
  p.swing = null; p.attackTimer = 0; p.chainTimer = 0.1;
  const delayed = swordAttack(p, 200, 100);
  p.swing = null; p.attackTimer = 0; p.chainTimer = 0;
  const reset = swordAttack(p, 200, 100);
  return opening === "opening" && quick.timing === "quick" &&
    delayed.timing === "delayed" && delayed.arc > quick.arc && reset.timing === "opening";
})()`), true);
console.log("Combo timing checks passed.");
