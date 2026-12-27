const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  resetRun();
  spawnParticles(game.particles, 10, 20, 1000, "#123");
  if (game.particles.length !== PARTICLE_POOL_LIMIT) return false;
  const before = particleAllocations;
  for (const particle of game.particles) particle.lifetime = 0;
  removeExpired(game.particles, "lifetime");
  spawnParticles(game.particles, 30, 40, 400, "#456");
  return particleAllocations === before && game.particles.length === 400 &&
    game.particles.every(p => p.x === 30 && p.y === 40 && p.color === "#456" && p.lifetime > 0);
})()`), true);
console.log("Particle pooling checks passed.");
