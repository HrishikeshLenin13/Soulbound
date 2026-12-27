const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  const roles = ["shield", "heal", "fly", "zone", "summon", "blink", "sniper", "elite"];
  return roles.every(role => {
    const effect = new RoleDeathEffect(0, 0, "#fff", role, 15);
    effect.update(0.5);
    return effect.lifetime <= 0 && effect.role === role && Number.isFinite(effect.x);
  });
})()`), true);
console.log("Role death effect lifetime checks passed.");
