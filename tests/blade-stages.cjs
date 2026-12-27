const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
for (let stage = 0; stage < 4; stage++) {
  const g = createGame();
  const result = g.run(`(() => {
    resetRun();
    const p = game.player;
    p.bladeStage = BLADE_ORDER[${stage}]; p.applyBladeStats(); p.dashCooldown = 0.8;
    const target = new Enemy(p.x + 40, p.y, "hunter", 1);
    target.spawnDelay = 0;
    const other = new Enemy(p.x + 60, p.y, "hunter", 1);
    other.spawnDelay = 0;
    game.enemies = [target, other];
    const attack = {angle: 0, finisher: true, damage: 10, hitIds: new Set()};
    resolveHit(attack, target, p, worldState());
    resolveHit(attack, target, p, worldState());
    return [p.dashCooldown, game.projectiles.length, other.health < other.maxHealth];
  })()`);
  assert.equal(result[0] < 0.8, stage === 1);
  assert.equal(result[1], stage === 2 ? 1 : 0);
  assert.equal(result[2], stage === 3);
}
console.log("Blade stage effects passed.");
