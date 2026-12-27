const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const g = createGame();
g.key("4"); g.run("resetRun(42)");
assert.equal(g.run("game.runType === 'dungeon' && game.dungeon.rooms.length === 16 && currentDungeonRoom().discovered"), true);
assert.equal(g.run(`(() => {
  const room = currentDungeonRoom();
  const dir = DUNGEON_DIRECTIONS.find(d => room.doors[d.name] !== undefined);
  const p = game.player;
  p.x = dir.name === "east" ? 942 : dir.name === "west" ? 18 : 495;
  p.y = dir.name === "south" ? 522 : dir.name === "north" ? 18 : 285;
  const oldX = p.x, oldY = p.y;
  updateDungeonMovement(oldX, oldY);
  return game.dungeon.current === room.doors[dir.name] && currentDungeonRoom().discovered &&
    game.dungeon.transition > 0 && !dungeonCircleBlocked(currentDungeonRoom(), p.x, p.y, p.radius);
})()`), true);
assert.equal(g.run(`(() => {
  const room = game.dungeon.rooms.find(r => r.type === "combat");
  enterDungeonRoom(room.id, null);
  if (!room.locked || !game.enemies.length) return false;
  game.enemies = [];
  finishDungeonEncounter();
  return !room.locked && room.cleared;
})()`), true);
g.run("returnToTitle()");
assert.equal(g.run("game.dungeon === null && game.mode === 'title'"), true);
console.log("Dungeon mode integration checks passed.");
