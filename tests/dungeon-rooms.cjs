const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const g = createGame();
g.run("game.runType = 'dungeon'; resetRun(18)");
assert.equal(g.run(`(() => {
  for (const type of ["treasure", "sanctuary", "trap"]) {
    const room = game.dungeon.rooms.find(r => r.type === type && r.id !== 0);
    enterDungeonRoom(room.id, null); game.player.x = 480; game.player.y = 270;
    game.player.health = 30; game.player.energy = 0;
    if (!interactDungeon() || interactDungeon() || !room.cleared) return false;
    if (type === "sanctuary" && game.player.health !== game.player.maxHealth) return false;
  }
  const puzzle = game.dungeon.rooms.find(r => r.type === "puzzle");
  enterDungeonRoom(puzzle.id, null);
  if (!puzzle.locked) return false;
  for (const i of [1, 0, 2]) {
    game.player.x = DUNGEON_SIGILS[i].x; game.player.y = DUNGEON_SIGILS[i].y;
    if (!interactDungeon()) return false;
  }
  return puzzle.cleared && !puzzle.locked && game.dungeon.gold === 100;
})()`), true);
console.log("Dungeon room interactions passed.");
