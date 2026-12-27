const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const game = createGame(23);
game.key("Enter");

assert.ok(game.run("UPGRADE_OPTIONS.length") >= 30);
assert.equal(game.run(`(() => {
  const player = game.player;
  const power = UPGRADE_OPTIONS.find(x => x.id === "power");
  for (let i = 0; i < 10; i++) applyUpgrade(player, power);
  return player.upgrades.power === power.max;
})()`), true, "blessing stacks are capped");
assert.equal(game.run(`(() => {
  const player = game.player;
  const wild = UPGRADE_OPTIONS.find(x => x.id === "burnamp");
  return applyUpgrade(player, wild);
})()`), false, "synergies require their prerequisite");
assert.equal(game.run(`(() => {
  const p = game.player;
  p.dashTimer = 0.12;
  p.invulnTimer = 0;
  const health = p.health;
  p.takeDamage(20);
  return p.health === health && p.counterTimer > 0 && game.profile.feats.includes("perfect-dodge");
})()`), true, "perfect dodge grants a counter");
assert.equal(game.run(`(() => {
  const p = game.player;
  p.dashTimer = 0; p.attackTimer = 0; p.swing = null;
  return swordAttack(p, p.x + 100, p.y, true).charged && p.counterTimer === 0;
})()`), true, "charged counter consumes the opportunity");
assert.equal(game.run(`(() => {
  game.profile.realms.push(0);
  cycleCosmetic(game.profile);
  const restored = readProfile();
  return restored.cosmetic === 1 && restored.feats.includes("perfect-dodge");
})()`), true, "cosmetics and feats persist");
for (let index = 0; index < 6; index++) {
  assert.equal(game.run(`(() => {
    const boss = createRealmBoss(${index}, 100, 100, 15);
    boss.spawnDelay = 0;
    for (let i = 0; i < 100; i++) boss.update(1 / 120, game.player, worldState());
    return Number.isFinite(boss.x) && Number.isFinite(boss.y);
  })()`), true, "finite boss movement " + index);
}
console.log("Progression, dodge, cosmetics and boss movement checks passed.");
