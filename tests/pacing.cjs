const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  resetRun();
  const enemies = Array.from({length: 5}, (_, i) => new Enemy(200, 200, "hunter", 1));
  game.enemies = enemies;
  for (let i = 0; i < 3; i++) enemies[i].state = "telegraph";
  const blocked = !canStartEnemyAttack(enemies[3], enemies);
  enemies[0].state = "recover";
  const released = canStartEnemyAttack(enemies[3], enemies);
  enemies[1].alive = false;
  return blocked && released && canStartEnemyAttack(enemies[4], enemies) &&
    canStartEnemyAttack(new Boss(200, 200, 0), enemies);
})()`), true);
console.log("Threat pacing checks passed.");
