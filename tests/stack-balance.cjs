const assert = require("node:assert/strict");
const {createGame} = require("./harness.cjs");
const {run} = createGame(42);
assert.equal(run(`(() => {
  const p = new Player(100, 100);
  p.bladeStage = "Eternal Blade";
  p.upgrades = {risk: 3, fury: 3, resonance: 3};
  p.health = p.maxHealth * .49; p.applyBladeStats();
  p.chainTimer = .2; p.attackChain = 2;
  Math.random = () => .99;
  const hit = swordAttack(p, 150, 100);
  return hit.damage === Math.round(62 * (1 + 3 * .18 + 3 * .2) * 1.65 * (1 + 3 * .15) * 1.15);
})()`), true);
console.log("Stacked risk, fury and finisher balance checks passed.");
