// Rooms use the same 960 × 540 coordinate system as the arena.
const DUNGEON_TILE = 30;
const DUNGEON_COLS = 32;
const DUNGEON_ROWS = 18;
const DUNGEON_DIRECTIONS = [
  {name: "north", dx: 0, dy: -1, opposite: "south"},
  {name: "east", dx: 1, dy: 0, opposite: "west"},
  {name: "south", dx: 0, dy: 1, opposite: "north"},
  {name: "west", dx: -1, dy: 0, opposite: "east"},
];
const DUNGEON_ROOM_TYPES = ["combat", "elite", "treasure", "sanctuary", "trap", "merchant", "puzzle", "boss"];

function dungeonRandom(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffleDungeon(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function createDungeon(seed) {
  const random = dungeonRandom(seed);
  const width = 4, height = 4;
  const rooms = Array.from({length: width * height}, (_, id) => ({
    id, x: id % width, y: Math.floor(id / width), doors: {}, type: "combat", discovered: false,
  }));
  function neighbors(room) {
    return DUNGEON_DIRECTIONS.filter(d => room.x + d.dx >= 0 && room.x + d.dx < width &&
      room.y + d.dy >= 0 && room.y + d.dy < height);
  }
  function connect(room, direction) {
    const other = rooms[(room.y + direction.dy) * width + room.x + direction.dx];
    room.doors[direction.name] = other.id;
    other.doors[direction.opposite] = room.id;
    return other;
  }
  // A spanning tree guarantees connectivity before optional loops are added.
  const visited = new Set([0]), stack = [rooms[0]];
  while (stack.length) {
    const room = stack[stack.length - 1];
    const options = neighbors(room).filter(d => !visited.has((room.y + d.dy) * width + room.x + d.dx));
    if (!options.length) { stack.pop(); continue; }
    const other = connect(room, options[Math.floor(random() * options.length)]);
    visited.add(other.id); stack.push(other);
  }
  for (const room of rooms) {
    for (const d of neighbors(room)) {
      if ((d.name === "east" || d.name === "south") && room.doors[d.name] === undefined && random() < 0.2) connect(room, d);
    }
  }
  const distance = new Map([[0, 0]]), queue = [rooms[0]];
  for (let i = 0; i < queue.length; i++) {
    for (const id of Object.values(queue[i].doors)) {
      if (!distance.has(id)) { distance.set(id, distance.get(queue[i].id) + 1); queue.push(rooms[id]); }
    }
  }
  const final = queue[queue.length - 1];
  const types = shuffleDungeon(["elite", "treasure", "sanctuary", "trap", "merchant", "puzzle",
    "combat", "combat", "combat", "combat", "elite", "trap", "treasure", "combat"], random);
  rooms[0].type = "sanctuary";
  final.type = "boss";
  let index = 0;
  for (const room of rooms) {
    if (room.id !== 0 && room !== final) room.type = types[index++];
    room.tiles = buildDungeonTiles(room.doors, random);
  }
  rooms[0].discovered = true;
  return {seed: Number(seed) >>> 0, width, height, rooms, current: 0, final: final.id, transition: 0};
}

function isDoorTile(direction, x, y) {
  const midX = Math.floor(DUNGEON_COLS / 2), midY = Math.floor(DUNGEON_ROWS / 2);
  if (direction === "north") return y === 0 && Math.abs(x - midX) <= 1;
  if (direction === "south") return y === DUNGEON_ROWS - 1 && Math.abs(x - midX) <= 1;
  if (direction === "west") return x === 0 && Math.abs(y - midY) <= 1;
  return x === DUNGEON_COLS - 1 && Math.abs(y - midY) <= 1;
}

function buildDungeonTiles(doors, random) {
  const tiles = Array.from({length: DUNGEON_ROWS}, (_, y) => Array.from({length: DUNGEON_COLS}, (_, x) => {
    if (x > 0 && y > 0 && x < DUNGEON_COLS - 1 && y < DUNGEON_ROWS - 1) return ".";
    return Object.keys(doors).some(d => isDoorTile(d, x, y)) ? "." : "#";
  }));
  // Keep the central corridors clear and reject obstacles that isolate floor.
  for (let i = 0; i < 18; i++) {
    const x = 2 + Math.floor(random() * (DUNGEON_COLS - 4));
    const y = 2 + Math.floor(random() * (DUNGEON_ROWS - 4));
    if (Math.abs(x - 16) <= 2 || Math.abs(y - 9) <= 2 || tiles[y][x] === "#") continue;
    tiles[y][x] = "#";
    if (!dungeonFloorConnected(tiles)) tiles[y][x] = ".";
  }
  return tiles;
}

function dungeonFloorConnected(tiles) {
  const start = [16, 9], queue = [start], seen = new Set([start.join(",")]);
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const d of DUNGEON_DIRECTIONS) {
      const nx = x + d.dx, ny = y + d.dy, key = nx + "," + ny;
      if (tiles[ny]?.[nx] === "." && !seen.has(key)) { seen.add(key); queue.push([nx, ny]); }
    }
  }
  return tiles.every((row, y) => row.every((tile, x) => tile !== "." || seen.has(x + "," + y)));
}

function dungeonSolid(room, x, y) {
  if (x < 0 || y < 0 || x >= DUNGEON_COLS || y >= DUNGEON_ROWS) return true;
  if (room.tiles[y][x] === "#") return true;
  return Boolean(room.locked && (x === 0 || y === 0 || x === DUNGEON_COLS - 1 || y === DUNGEON_ROWS - 1));
}

function dungeonCircleBlocked(room, x, y, radius) {
  const left = Math.floor((x - radius) / DUNGEON_TILE), right = Math.floor((x + radius) / DUNGEON_TILE);
  const top = Math.floor((y - radius) / DUNGEON_TILE), bottom = Math.floor((y + radius) / DUNGEON_TILE);
  for (let ty = top; ty <= bottom; ty++) for (let tx = left; tx <= right; tx++) {
    if (!dungeonSolid(room, tx, ty)) continue;
    const nearX = Math.max(tx * DUNGEON_TILE, Math.min(x, (tx + 1) * DUNGEON_TILE));
    const nearY = Math.max(ty * DUNGEON_TILE, Math.min(y, (ty + 1) * DUNGEON_TILE));
    if ((x - nearX) ** 2 + (y - nearY) ** 2 < radius ** 2) return true;
  }
  return false;
}

function dungeonLineClear(room, x1, y1, x2, y2) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 5));
  for (let i = 0; i <= steps; i++) {
    const x = x1 + (x2 - x1) * i / steps, y = y1 + (y2 - y1) * i / steps;
    if (dungeonSolid(room, Math.floor(x / DUNGEON_TILE), Math.floor(y / DUNGEON_TILE))) return false;
  }
  return true;
}

function moveDungeonActor(room, actor, x, y) {
  // Knockback can span a whole tile. Sweep in short steps to prevent tunneling.
  const dx = x - actor.x, dy = y - actor.y;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8));
  for (let i = 1; i <= steps; i++) {
    const nextX = actor.x + dx / steps, nextY = actor.y + dy / steps;
    if (!dungeonCircleBlocked(room, nextX, actor.y, actor.radius)) actor.x = nextX;
    if (!dungeonCircleBlocked(room, actor.x, nextY, actor.radius)) actor.y = nextY;
  }
}

function dungeonExit(room, actor) {
  if (room.locked) return null;
  const margin = actor.radius + 8;
  const centerX = (Math.floor(DUNGEON_COLS / 2) + 0.5) * DUNGEON_TILE;
  const centerY = (Math.floor(DUNGEON_ROWS / 2) + 0.5) * DUNGEON_TILE;
  const tolerance = DUNGEON_TILE * 1.5 - actor.radius;
  for (const d of DUNGEON_DIRECTIONS) {
    if (room.doors[d.name] === undefined) continue;
    if (d.name === "north" && actor.y <= margin && Math.abs(actor.x - centerX) <= tolerance ||
        d.name === "south" && actor.y >= DUNGEON_ROWS * DUNGEON_TILE - margin && Math.abs(actor.x - centerX) <= tolerance ||
        d.name === "west" && actor.x <= margin && Math.abs(actor.y - centerY) <= tolerance ||
        d.name === "east" && actor.x >= DUNGEON_COLS * DUNGEON_TILE - margin && Math.abs(actor.y - centerY) <= tolerance) return d;
  }
  return null;
}

function dungeonArrival(direction, radius) {
  const x = (Math.floor(DUNGEON_COLS / 2) + 0.5) * DUNGEON_TILE;
  const y = (Math.floor(DUNGEON_ROWS / 2) + 0.5) * DUNGEON_TILE;
  const inset = DUNGEON_TILE + radius + 4;
  return {x: direction === "east" ? inset : direction === "west" ? DUNGEON_COLS * DUNGEON_TILE - inset : x,
    y: direction === "south" ? inset : direction === "north" ? DUNGEON_ROWS * DUNGEON_TILE - inset : y};
}
