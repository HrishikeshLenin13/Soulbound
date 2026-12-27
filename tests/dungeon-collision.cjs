const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  const d = createDungeon(42), room = d.rooms[0];
  const actor = {x: 495, y: 55, radius: 14};
  moveDungeonActor(room, actor, 10, 55);
  if (actor.x === 10) return false;
  const dir = DUNGEON_DIRECTIONS.find(x => room.doors[x.name] !== undefined);
  const arrival = dungeonArrival(dir.name, 14);
  const next = d.rooms[room.doors[dir.name]];
  if (dungeonCircleBlocked(next, arrival.x, arrival.y, 14)) return false;
  const door = dir.name === "north" || dir.name === "south"
    ? {x: 495, y: dir.name === "north" ? 18 : 522, radius: 14}
    : {x: dir.name === "west" ? 18 : 942, y: 285, radius: 14};
  if (dungeonExit(room, door)?.name !== dir.name) return false;
  room.locked = true;
  if (dungeonExit(room, door) || !dungeonCircleBlocked(room, door.x, door.y, 14)) return false;
  const testRoom = {locked: false, tiles: Array.from({length: 18}, () => Array(32).fill("."))};
  testRoom.tiles[5][10] = "#";
  return !dungeonLineClear(testRoom, 285, 165, 345, 165) && dungeonLineClear(testRoom, 285, 135, 345, 135);
})()`), true);
console.log("Dungeon collision and doorway checks passed.");
