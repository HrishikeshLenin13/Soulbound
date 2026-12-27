const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  for (let seed = 0; seed < 500; seed++) {
    const dungeon = createDungeon(seed);
    const seen = new Set([0]), queue = [0];
    for (let i = 0; i < queue.length; i++) {
      const room = dungeon.rooms[queue[i]];
      if (!dungeonFloorConnected(room.tiles)) return false;
      for (const dir of DUNGEON_DIRECTIONS) {
        const id = room.doors[dir.name];
        if (id === undefined) continue;
        if (dungeon.rooms[id].doors[dir.opposite] !== room.id) return false;
        if (!seen.has(id)) { seen.add(id); queue.push(id); }
      }
    }
    if (seen.size !== dungeon.rooms.length || dungeon.rooms[dungeon.final].type !== "boss" ||
      new Set(dungeon.rooms.map(r => r.type)).size !== 8) return false;
  }
  return JSON.stringify(createDungeon(42)) === JSON.stringify(createDungeon(42));
})()`), true);
console.log("500 seeded dungeon connectivity checks passed.");
