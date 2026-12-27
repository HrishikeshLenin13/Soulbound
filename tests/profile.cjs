const { performance } = require("node:perf_hooks");
const { createGame } = require("./harness.cjs");
const game = createGame(123);
game.key("Enter");
game.run(`
  settings.volume = 0;
  game.player.invulnTimer = 100000;
  game.enemies = Array.from({ length: 24 }, (_, i) => {
    const enemy = createRealmEnemy(["wisp", "thorn", "sniper", "cinder"][i % 4],
      40 + (i % 8) * 120, 50 + Math.floor(i / 8) * 170, 10);
    enemy.spawnDelay = 0;
    return enemy;
  });
  spawnParticles(game.particles, 480, 270, 300);
`);
for (let i = 0; i < 3; i++) game.run("for (let n = 0; n < 200; n++) updatePlaying(1/120)");
const start = performance.now();
game.run("for (let n = 0; n < 1200; n++) updatePlaying(1/120)");
console.log("Mean simulation step with 24 enemies:", ((performance.now() - start) / 1200).toFixed(3), "ms");
