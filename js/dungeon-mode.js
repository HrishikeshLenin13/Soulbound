// Dungeon state is separate from arena waves and their saved scores.
function initializeDungeon(seed) {
  game.dungeon = createDungeon(seed === null ? Math.floor(Math.random() * 4294967296) : seed);
  enterDungeonRoom(0, null);
}

function currentDungeonRoom() {
  return game.dungeon?.rooms[game.dungeon.current] || null;
}

function dungeonSpawnPoints(room, count) {
  const random = dungeonRandom(game.dungeon.seed ^ (room.id * 7919));
  const candidates = [];
  for (let y = 2; y < DUNGEON_ROWS - 2; y++) for (let x = 2; x < DUNGEON_COLS - 2; x++) {
    const point = {x: (x + 0.5) * DUNGEON_TILE, y: (y + 0.5) * DUNGEON_TILE};
    if (!dungeonCircleBlocked(room, point.x, point.y, 24) &&
      Math.hypot(point.x - game.player.x, point.y - game.player.y) > 130) candidates.push(point);
  }
  return shuffleDungeon(candidates, random).slice(0, count);
}

function enterDungeonRoom(id, direction) {
  const dungeon = game.dungeon, room = dungeon.rooms[id];
  dungeon.current = id;
  room.discovered = true;
  game.wave = Math.max(1, id + 1);
  game.enemies = []; game.projectiles = []; game.zones = [];
  game.shards = []; game.floaters = [];
  game.bossActive = room.type === "boss" && !room.cleared;
  game.hazard = null;
  if (direction) {
    const arrival = dungeonArrival(direction, game.player.radius);
    game.player.x = arrival.x; game.player.y = arrival.y;
    game.player.velocity.x = 0; game.player.velocity.y = 0;
    game.player.dashTimer = 0;
    dungeon.transition = 0.3;
  }
  if (!room.cleared && ["combat", "elite", "boss"].includes(room.type)) {
    room.locked = true;
    const wave = Math.min(15, id + 2);
    if (room.type === "boss") {
      game.enemies.push(createRealmBoss(5, 480, 150, wave));
    } else {
      const types = room.type === "elite" ? ["elite", "thorn", "sniper"] :
        ["wisp", "cinder", "thorn", "sniper", "mender"];
      const points = dungeonSpawnPoints(room, room.type === "elite" ? 4 : 5 + Math.floor(id / 4));
      points.forEach((point, i) => {
        const enemy = createRealmEnemy(types[i % types.length], point.x, point.y, wave);
        enemy.spawnDelay = 0.6 + i * 0.12;
        game.enemies.push(enemy);
      });
    }
  } else if (!room.cleared) {
    room.locked = false;
  }
  game.bannerText = DUNGEON_LABELS[room.type];
  game.bannerTime = 1.4;
}

const DUNGEON_LABELS = {
  combat: "Combat vault", elite: "Elite vault", treasure: "Treasure vault",
  sanctuary: "Spirit sanctuary", trap: "Trap vault", merchant: "Merchant hall",
  puzzle: "Seal chamber", boss: "Throne chamber",
};

function updateDungeonMovement(previousX, previousY) {
  const room = currentDungeonRoom();
  if (!room) return;
  const player = game.player, x = player.x, y = player.y;
  player.x = previousX; player.y = previousY;
  moveDungeonActor(room, player, x, y);
  const exit = dungeonExit(room, player);
  if (exit) enterDungeonRoom(room.doors[exit.name], exit.name);
}

function finishDungeonEncounter() {
  const room = currentDungeonRoom();
  if (!room || !room.locked || game.enemies.length) return;
  room.locked = false; room.cleared = true;
  game.score += 150 * game.wave;
  game.player.gainEnergy(15);
  game.bannerText = "Chamber cleared"; game.bannerTime = 1.4;
  if (room.type === "boss") endRun(true);
}

function paintDungeonRoom(context, room) {
  context.fillStyle = "#151524"; context.fillRect(0, 0, 960, 540);
  for (let y = 0; y < DUNGEON_ROWS; y++) for (let x = 0; x < DUNGEON_COLS; x++) {
    const px = x * DUNGEON_TILE, py = y * DUNGEON_TILE;
    if (room.tiles[y][x] === "#") {
      context.fillStyle = "#29283b"; context.fillRect(px, py, 30, 30);
      context.strokeStyle = "#41405a"; context.strokeRect(px + 2, py + 2, 26, 26);
    } else {
      context.fillStyle = (x + y) % 2 ? "#181827" : "#1b1a2b";
      context.fillRect(px, py, 30, 30);
      context.strokeStyle = "#242337"; context.strokeRect(px, py, 30, 30);
    }
  }
  for (const dir of DUNGEON_DIRECTIONS) {
    if (room.doors[dir.name] === undefined) continue;
    const x = dir.name === "west" ? 0 : dir.name === "east" ? 930 : 480;
    const y = dir.name === "north" ? 0 : dir.name === "south" ? 510 : 270;
    context.fillStyle = room.locked ? "#b45364" : "#67e8f9";
    context.fillRect(x + 3, y + 3, 24, 24);
  }
}

function drawDungeonMap(context, dungeon) {
  const size = 15, left = context.canvas.width - 82, top = 108;
  context.save();
  context.fillStyle = "rgba(10, 8, 20, 0.85)"; context.fillRect(left - 5, top - 5, 70, 70);
  for (const room of dungeon.rooms) {
    if (!room.discovered) continue;
    context.fillStyle = room.id === dungeon.current ? "#67e8f9" : "#7565a6";
    context.fillRect(left + room.x * size, top + room.y * size, size - 2, size - 2);
  }
  context.restore();
}
