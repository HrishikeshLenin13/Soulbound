const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const g = createGame();
assert.equal(g.run(`(() => {
  game.runType = "dungeon"; resetRun(42);
  const d = game.dungeon, p = game.player;
  if (DUNGEON_SKILLS.length !== 30 || purchaseDungeonSkill(d, p, 4)) return false;
  d.skillPoints = 100;
  for (let id = 0; id < 30; id++) {
    if (id === 8 || id === 18) continue;
    if (!purchaseDungeonSkill(d, p, id)) return false;
  }
  if (!purchaseDungeonSkill(d, p, 8) || !purchaseDungeonSkill(d, p, 18)) return false;
  return d.skills.length === 30 && !purchaseDungeonSkill(d, p, 0) &&
    p.damage === 32 && p.skillBonuses.speed > 0 && p.skillBonuses.energyCost === 3;
})()`), true);
g.key("y"); assert.equal(g.run("game.mode"), "skills");
g.key("ArrowRight"); assert.equal(g.run("game.skillSelection"), 10);
g.key("Escape"); assert.equal(g.run("game.mode"), "playing");
assert.equal(g.run(`(() => {
  const p = game.player;
  p.dashCooldown = 0; p.dashTimer = 0; p.skillBonuses = {};
  dash(p, {}); const normal = p.dashCooldown;
  p.dashCooldown = 0; p.dashTimer = 0; p.skillBonuses = skillBonuses([21, 24, 28]);
  dash(p, {}); return p.dashCooldown < normal;
})()`), true);
console.log("Dungeon skill tree checks passed.");
