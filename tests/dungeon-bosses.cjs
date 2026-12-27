const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  game.runType = "dungeon"; resetRun(42);
  for (let i = 0; i < 4; i++) {
    const boss = new DungeonBoss(i, 480, 150);
    game.enemies = [boss]; boss.spawnDelay = 0;
    const patterns = [];
    for (let phase = 1; phase <= 3; phase++) {
      boss.phase = phase;
      for (let j = 0; j < 4; j++) { boss.beginPattern(game.player); patterns.push(boss.currentPattern); }
      boss.attack(game.player, worldState());
    }
    if (new Set(patterns).size !== 4) return false;
    game.player.x = BOSS_SEALS[0].x; game.player.y = BOSS_SEALS[0].y;
    if (!useBossSeal() || useBossSeal() || boss.exposed <= 0) return false;
    boss.update(6, game.player, worldState());
    if (boss.exposed !== 0) return false;
  }
  return true;
})()`), true);
console.log("Four dungeon boss phase, seal and pattern checks passed.");
