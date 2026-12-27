const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
for (const role of ["thorn", "sniper", "cinder"]) {
  const { run } = createGame();
  assert.equal(run(`(() => {
    resetRun();
    const e = createRealmEnemy("${role}", 200, 200, 3);
    e.spawnDelay = 0;
    const w = worldState(), p = game.player;
    game.enemies = [e];
    e.state = "telegraph"; e.timer = 0.01; e.attackAngle = 0;
    e.update(0.02, p, w);
    const pending = e.followupPending;
    for (let i = 0; i < 120 && !e.followupActive; i++) e.update(1 / 120, p, w);
    const warning = e.state === "telegraph" && e.followupActive && e.timer > 0;
    e.update(0.41, p, w);
    return pending && warning && !e.followupActive && !e.followupPending;
  })()`), true, role);
}
console.log("Enemy follow-up checks passed.");
