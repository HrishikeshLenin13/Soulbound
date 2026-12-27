// Dungeon state is separate from arena waves and their saved scores.
function initializeDungeon(seed) {
  game.dungeon = game.expedition?createExpeditionFloor(game.expedition.seed,game.expedition.floor,game.expedition.algorithm):createDungeon(seed === null ? Math.floor(Math.random() * 4294967296) : seed);
  game.dungeon.gold = 0;
  game.dungeon.camera = {x: 0, y: 0, zoom: 1, time: 0};
  game.dungeon.inventory = createInventory();
  game.dungeon.lootRoll = 0;
  game.dungeon.skills = [];
  game.dungeon.skillPoints = 1;
  game.dungeon.quests = createQuestLog();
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
    const wave = Math.min(20, id + 2 + (game.expedition?.floor || 0) * 2);
    if (room.type === "boss") {
      game.enemies.push(new DungeonBoss(dungeon.seed % DUNGEON_BOSSES.length, 480, 150));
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
    room.locked = room.type === "puzzle";
  }
  updateDungeonCamera(0, true);
  if (!room.feature) room.feature = {progress: 0, timer: 1.5,
    sequence: game.expedition&&room.type==="puzzle"?
      shuffleDungeon([0,1,2],dungeonRandom(dungeon.seed^room.id)):[1,0,2]};
  game.bannerText = room.type === "boss" && game.enemies[0] ? game.enemies[0].name : DUNGEON_LABELS[room.type];
  game.bannerTime = 1.4;
  saveDungeonCheckpoint();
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
  if (exit) {
    if(!expeditionDoorAllowed(room.doors[exit.name])){
      player.x=previousX;player.y=previousY;
      game.bannerText="Find the puzzle seal key";game.bannerTime=1;
    }else enterDungeonRoom(room.doors[exit.name], exit.name);
  }
}

function finishDungeonEncounter() {
  const room = currentDungeonRoom();
  if (!room || !room.locked || room.type === "puzzle" || game.enemies.length) return;
  room.locked = false; room.cleared = true;
  game.score += 150 * game.wave;
  game.player.gainEnergy(15);
  game.dungeon.gold += room.type === "elite" ? 35 : 15;
  recordDungeonEvent(room.type);
  if (room.type === "boss") {
    const reward = DUNGEON_BOSSES[game.dungeon.seed % DUNGEON_BOSSES.length].reward;
    if (!addInventoryItem(game.dungeon.inventory, reward)) {
      if (!room.drops) room.drops = [];
      room.drops.push({id: reward, x: 480, y: 150});
    }
    game.bannerText = "Boss defeated · " + ITEM_BY_ID[reward].name;
  }
  if (room.type !== "boss") game.bannerText = "Chamber cleared";
  game.bannerTime = 1.4;
  if (room.type === "boss") {
    if(game.expedition&&advanceExpeditionFloor())return;
    // The expedition ends here, so settle the final quest and remaining gold now.
    claimDungeonQuest(game.dungeon, 14);
    game.dungeon.cashOut = game.dungeon.gold * 5;
    game.score += game.dungeon.cashOut;
    endRun(true);
  }
  else saveDungeonCheckpoint();
}

function drawDungeonMap(context, dungeon) {
  const size = 15, left = GAME_WIDTH - 82, top = 108;
  context.save();
  context.fillStyle = "rgba(10, 8, 20, 0.85)"; context.fillRect(left - 5, top - 5, 70, 70);
  for (const room of dungeon.rooms) {
    if (!room.discovered) continue;
    context.fillStyle = room.id === dungeon.current ? "#67e8f9" : "#7565a6";
    context.fillRect(left + room.x * size, top + room.y * size, size - 2, size - 2);
  }
  context.restore();
}

const DUNGEON_SIGILS = [{x: 360, y: 285}, {x: 480, y: 285}, {x: 600, y: 285}];

function nearDungeonPoint(point) {
  return Math.hypot(game.player.x - point.x, game.player.y - point.y) < 48;
}

function interactDungeon() {
  const room = currentDungeonRoom();
  if (!room || game.mode !== "playing") return false;
  if (useBossSeal() || openDungeonService()) return true;
  if (room.id === 0 || room.cleared) return false;
  const feature = room.feature;
  if (room.type === "puzzle") {
    const index = DUNGEON_SIGILS.findIndex(nearDungeonPoint);
    if (index < 0) return false;
    feature.progress = index === feature.sequence[feature.progress] ? feature.progress + 1 : 0;
    if (feature.progress === feature.sequence.length) {
      room.cleared = true; room.locked = false; game.dungeon.gold += 30; recordDungeonEvent("puzzle");
      if(game.expedition){
        game.dungeon.expeditionKey=true;
        const secret=game.dungeon.rooms[game.dungeon.secretRoom];
        if(secret)secret.discovered=true;
      }
      game.bannerText = game.expedition ? "Seal key acquired · +30 gold" : "Seal opened · +30 gold";
      saveDungeonCheckpoint();
    } else game.bannerText = "Seal " + feature.progress + "/3";
    game.bannerTime = 1.3;
    return true;
  }
  if (!nearDungeonPoint({x: 480, y: 270})) return false;
  if (room.type === "treasure") {
    game.dungeon.gold += 45;
    const random = dungeonRandom(game.dungeon.seed ^ room.id);
    const item = rollDungeonLoot(random, game.wave);
    if (!addInventoryItem(game.dungeon.inventory, item)) {
      if (!room.drops) room.drops = [];
      room.drops.push({id: item, x: 480, y: 270});
    }
    game.bannerText = "Treasure · +45 gold · " + ITEM_BY_ID[item].name;
  } else if (room.type === "sanctuary") {
    game.player.health = game.player.maxHealth; game.player.energy = game.player.maxEnergy;
    game.bannerText = "Spirit restored";
  } else if (room.type === "trap") {
    game.dungeon.gold += 25; game.bannerText = "Trap disarmed · +25 gold";
  } else return false;
  room.cleared = true; room.locked = false; recordDungeonEvent(room.type); game.bannerTime = 1.3;
  saveDungeonCheckpoint();
  return true;
}

function updateDungeonFeatures(dt) {
  const room = currentDungeonRoom();
  if (!room || room.cleared || room.type !== "trap") return;
  room.feature.timer -= dt;
  if (room.feature.timer <= 0) {
    room.feature.timer = 3;
    const offset = room.feature.progress++ % 4;
    const point = [{x: 360, y: 240}, {x: 600, y: 300}, {x: 480, y: 270}, {x: 720, y: 270}][offset];
    game.zones.push({...point, radius: 44, timer: 1, active: false, hit: false, damage: 12, color: "#fb7185"});
  }
}

function drawDungeonFeatures(context, room) {
  if (!room || room.id === 0 || room.cleared || ["combat", "elite", "boss"].includes(room.type)) return;
  const points = room.type === "puzzle" ? DUNGEON_SIGILS : [{x: 480, y: 270}];
  const colors = {treasure: "#fbbf24", sanctuary: "#6ee7b7", trap: "#fb7185", puzzle: "#c4b5fd", merchant: "#67e8f9"};
  context.save();
  points.forEach((point, i) => {
    context.strokeStyle = colors[room.type] || "#ffffff"; context.lineWidth = 3;
    context.beginPath(); context.moveTo(point.x, point.y - 17);
    context.lineTo(point.x + 17, point.y); context.lineTo(point.x, point.y + 17);
    context.lineTo(point.x - 17, point.y); context.closePath(); context.stroke();
    if (room.type === "puzzle") {
      context.fillStyle = "#f8fafc"; context.font = "13px sans-serif";
      context.textAlign = "center"; context.fillText(String(i + 1), point.x, point.y + 4);
    }
  });
  context.restore();
}

function drawDungeonPrompt(context, room) {
  context.save();
  context.textAlign = "center"; context.font = "14px sans-serif"; context.fillStyle = "#fef3c7";
  const label = room.id === 0 ? "F  Talk to a sanctuary resident" : room.cleared ? "Chamber resolved" : room.type === "puzzle" ?
    "F  Seals " + room.feature.sequence.map(i => i + 1).join(" → ") + " · " + room.feature.progress + "/3" :
    room.type === "merchant" ? "Merchant hall" : room.locked ? "Defeat enemies to unlock doors" : "F  Interact";
  context.fillText(label + "   ·   Gold " + game.dungeon.gold + "   ·   I Inventory · Y Skills", GAME_WIDTH / 2, GAME_HEIGHT - 15);
  context.restore();
}

function drawDungeonLoot(context, room) {
  if (!room?.drops) return;
  context.save();
  for (const drop of room.drops) {
    context.fillStyle = ["#cbd5e1", "#86efac", "#60a5fa", "#c084fc", "#fbbf24"][ITEM_BY_ID[drop.id].rarity];
    context.beginPath(); context.moveTo(drop.x, drop.y - 8);
    context.lineTo(drop.x + 6, drop.y); context.lineTo(drop.x, drop.y + 8);
    context.lineTo(drop.x - 6, drop.y); context.closePath(); context.fill();
  }
  context.restore();
}
