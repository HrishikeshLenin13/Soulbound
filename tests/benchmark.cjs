// Local benchmark. Heap delta is a coarse runtime observation, not total allocations.
const { performance } = require("node:perf_hooks");
const { createGame } = require("./harness.cjs");
const { run } = createGame(123);
const step = run(`(() => {
  resetRun();
  game.enemies = Array.from({length: 24}, (_, i) =>
    createRealmEnemy(["wisp", "thorn", "sniper", "cinder"][i % 4], 80 + (i % 8) * 105, 80 + Math.floor(i / 8) * 150, 5));
  for (const enemy of game.enemies) enemy.spawnDelay = 1000;
  return i => {
    if (i % 8 === 0) spawnParticles(game.particles, 480, 270, 24, "#a78bfa");
    updatePlaying(1 / 120);
  };
})()`);
for (let i = 0; i < 500; i++) step(i);
const heapBefore = process.memoryUsage().heapUsed;
const samples = [];
const start = performance.now();
for (let i = 0; i < 3000; i++) {
  const t = performance.now();
  step(i);
  samples.push(performance.now() - t);
}
const elapsed = performance.now() - start;
samples.sort((a, b) => a - b);
const percentile = p => samples[Math.floor((samples.length - 1) * p)].toFixed(3);
console.log(JSON.stringify({
  workload: "24 enemies, 24 particles every 8 steps", steps: samples.length,
  elapsedMs: +elapsed.toFixed(2), p50Ms: +percentile(0.5), p95Ms: +percentile(0.95),
  p99Ms: +percentile(0.99), heapDeltaBytes: process.memoryUsage().heapUsed - heapBefore,
  particleAllocations: run("particleAllocations"),
}, null, 2));
