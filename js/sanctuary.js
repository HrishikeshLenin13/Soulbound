// Sanctuary services and quest progress belong to the current dungeon expedition.
const SANCTUARY_NPCS = [
  {name: "Iona", role: "Blade tutor", x: 300, y: 285, line: "A sword remembers every mistake. Give it something better to remember.", action: "skills"},
  {name: "Vale", role: "Relic merchant", x: 390, y: 285, line: "Everything has a price. Even the stories attached to it.", action: "shop"},
  {name: "Neris", role: "Quest archivist", x: 480, y: 285, line: "The vault leaves records in places ink cannot reach. Bring me evidence.", action: "quests"},
  {name: "Sera", role: "Spirit healer", x: 570, y: 285, line: "Rest your spirit. The door will still be there when you wake.", action: "heal"},
  {name: "Ren", role: "Cartographer", x: 660, y: 285, line: "The halls shift with every descent. Trust the paths you have walked.", action: "map"},
];

const DUNGEON_QUESTS = [
  ["First Blood", "kills", 3, 20], ["Vault Hunter", "kills", 8, 30],
  ["Silent Blade", "kills", 15, 45], ["Deep Cleansing", "kills", 30, 70],
  ["Clear the Vault", "combat", 1, 20], ["Hall Patrol", "combat", 3, 45],
  ["Elite Hunter", "elite", 1, 35], ["Oathbreaker", "elite", 2, 55],
  ["Lost Relic", "treasure", 1, 25], ["Spring Pilgrim", "sanctuary", 1, 20],
  ["Trapbreaker", "trap", 1, 25], ["Seal Reader", "puzzle", 1, 30],
  ["Armed Spirit", "equip", 1, 20], ["First Lesson", "skill", 1, 20],
  ["Thronebreaker", "boss", 1, 100],
].map(([name, event, target, reward], id) => ({id, name, event, target, reward}));

function createQuestLog() {
  return {events: {}, accepted: {}, claimed: []};
}

function recordDungeonEvent(event) {
  const log = game.dungeon?.quests;
  if (log) log.events[event] = (log.events[event] || 0) + 1;
}

function acceptDungeonQuest(log, id) {
  const quest = DUNGEON_QUESTS[id];
  if (!quest || Object.hasOwn(log.accepted, id) || log.claimed.includes(id)) return false;
  log.accepted[id] = log.events[quest.event] || 0;
  return true;
}

function questProgress(log, id) {
  const quest = DUNGEON_QUESTS[id];
  if (!quest || !Object.hasOwn(log.accepted, id)) return 0;
  return Math.min(quest.target, Math.max(0, (log.events[quest.event] || 0) - log.accepted[id]));
}

function claimDungeonQuest(dungeon, id) {
  const log = dungeon.quests, quest = DUNGEON_QUESTS[id];
  if (!quest || log.claimed.includes(id) || !Object.hasOwn(log.accepted, id) ||
      questProgress(log, id) < quest.target) return false;
  log.claimed.push(id); delete log.accepted[id];
  dungeon.gold += quest.reward;
  return true;
}

function nearbyDungeonNpc() {
  const p = game.player;
  return SANCTUARY_NPCS.find(npc => Math.hypot(npc.x - p.x, npc.y - p.y) < 40) || null;
}

function openDungeonService() {
  const room = currentDungeonRoom();
  if (!room) return false;
  const npc = room.id === 0 ? nearbyDungeonNpc() : null;
  if (npc) {
    game.serviceNpc = SANCTUARY_NPCS.indexOf(npc);
    game.serviceReturn = "playing"; game.mode = "dialogue";
    return true;
  }
  if (room.type === "merchant" && nearDungeonPoint({x: 480, y: 270})) {
    openDungeonShop("playing");
    return true;
  }
  return false;
}

function openDungeonShop(returnMode) {
  game.serviceReturn = returnMode; game.serviceSelection = 0; game.mode = "shop";
}

function activateNpcService() {
  const npc = SANCTUARY_NPCS[game.serviceNpc];
  if (npc.action === "heal") {
    game.player.health = game.player.maxHealth; game.player.energy = game.player.maxEnergy;
    game.bannerText = "Spirit restored"; game.bannerTime = 1.4; game.mode = "playing";
  } else if (npc.action === "map") {
    game.mode = "map";
  } else if (npc.action === "skills") {
    game.skillReturn = "playing"; game.skillSelection = 0; game.mode = "skills";
  } else if (npc.action === "shop") openDungeonShop("playing");
  else { game.serviceSelection = 0; game.mode = "quests"; }
}

function dungeonShopStock(dungeon, roomId) {
  if (!dungeon.shops) dungeon.shops = {};
  if (!dungeon.shops[roomId]) {
    const random = dungeonRandom(dungeon.seed ^ (roomId * 104729 + 13));
    const gear = shuffleDungeon(ITEM_CATALOG.filter(i => i.slot !== "consumable" && i.rarity <= 2), random);
    dungeon.shops[roomId] = [...gear.slice(0, 3).map(i => i.id), "health-tonic", "spirit-tonic", "greater-tonic"];
  }
  return dungeon.shops[roomId];
}

function dungeonShopPrice(id) {
  const item = ITEM_BY_ID[id];
  return item ? [15, 28, 50, 85, 130][item.rarity] + (item.slot === "consumable" ? 0 : 10) : Infinity;
}

function buyDungeonItem(dungeon, roomId, index) {
  const stock = dungeonShopStock(dungeon, roomId), id = stock[index], price = dungeonShopPrice(id);
  if (!id || dungeon.gold < price || !addInventoryItem(dungeon.inventory, id)) return false;
  dungeon.gold -= price;
  stock[index] = null;
  saveDungeonCheckpoint();
  return true;
}

function serviceKey(key) {
  if (["dialogue", "quests", "shop", "map"].includes(game.mode)) {
    if (key === "escape") { game.mode = "playing"; return true; }
    if (game.mode === "dialogue" && key === "enter") { activateNpcService(); return true; }
    if (game.mode === "map") return true;
    const count = game.mode === "quests" ? DUNGEON_QUESTS.length :
      game.mode === "shop" ? dungeonShopStock(game.dungeon, game.dungeon.current).length : 1;
    if (key === "arrowup") game.serviceSelection = (game.serviceSelection + count - 1) % count;
    if (key === "arrowdown") game.serviceSelection = (game.serviceSelection + 1) % count;
    if (key === "enter" && game.mode === "quests") {
      const log = game.dungeon.quests, id = game.serviceSelection;
      if (!claimDungeonQuest(game.dungeon, id)) acceptDungeonQuest(log, id);
    }
    if (key === "enter" && game.mode === "shop") buyDungeonItem(game.dungeon, game.dungeon.current, game.serviceSelection);
    if (key === "enter") saveDungeonCheckpoint();
    return true;
  }
  return false;
}

function drawSanctuaryNpcs(context, room) {
  if (!room || room.id !== 0) return;
  context.save(); context.textAlign = "center"; context.font = "12px sans-serif";
  for (const npc of SANCTUARY_NPCS) {
    context.fillStyle = "#f2d190"; context.beginPath();
    context.moveTo(npc.x, npc.y - 18); context.lineTo(npc.x + 10, npc.y + 10);
    context.lineTo(npc.x - 10, npc.y + 10); context.closePath(); context.fill();
    context.fillStyle = "#e2e8f0"; context.fillText(npc.name, npc.x, npc.y + 26);
  }
  context.restore();
}

function serviceRows() {
  if (game.mode === "quests") {
    const log = game.dungeon.quests;
    return DUNGEON_QUESTS.map(q => q.name + " · " + (log.claimed.includes(q.id) ? "Claimed" :
      Object.hasOwn(log.accepted, q.id) ? questProgress(log, q.id) + "/" + q.target : "Available") + " · " + q.reward + " gold");
  }
  if (game.mode === "shop") return dungeonShopStock(game.dungeon, game.dungeon.current).map(id =>
    id ? ITEM_BY_ID[id].name + " · " + dungeonShopPrice(id) + " gold" : "Sold");
  return [];
}

function drawDungeonService(context) {
  context.save(); context.fillStyle = "rgba(41,45,50,.97)"; context.fillRect(80, 35, 800, 470);
  context.textAlign = "left"; context.font = "bold 24px Georgia, serif"; context.fillStyle = "#f4f1e8";
  if (game.mode === "dialogue") {
    const npc = SANCTUARY_NPCS[game.serviceNpc];
    context.fillText(npc.name + " · " + npc.role, 115, 85);
    context.font = "17px sans-serif"; context.fillStyle = "#f8fafc";
    context.fillText(npc.line, 115, 155, 720);
    context.fillText("Enter · " + npc.action + "    Esc · Leave", 115, 455);
  } else if (game.mode === "map") {
    context.fillText("Cartographer's map", 115, 85);
    const size = 60;
    for (const room of game.dungeon.rooms) {
      if (!room.discovered) continue;
      context.fillStyle = room.id === game.dungeon.current ? "#f2d190" : "#7565a6";
      context.fillRect(365 + room.x * size, 115 + room.y * size, size - 5, size - 5);
      context.fillStyle = "#0f172a"; context.font = "12px sans-serif";
      context.fillText(room.type, 370 + room.x * size, 145 + room.y * size, 52);
    }
    context.fillStyle = "#cbd5e1"; context.fillText("Esc · Return", 115, 475);
  } else {
    context.fillText(game.mode === "quests" ? "Quest archive" : "Relic merchant", 115, 80);
    const rows = serviceRows(), start = Math.max(0, Math.min(game.serviceSelection - 4, rows.length - 9));
    context.font = "16px sans-serif";
    for (let i = start; i < Math.min(rows.length, start + 9); i++) {
      const y = 120 + (i - start) * 36;
      if (i === game.serviceSelection) { context.fillStyle = "#31264c"; context.fillRect(110, y - 22, 735, 30); }
      context.fillStyle = "#e2e8f0"; context.fillText(rows[i], 120, y);
    }
    context.fillStyle = "#a5f3fc"; context.fillText("↑ / ↓ Select · Enter " +
      (game.mode === "quests" ? "Accept / Claim" : "Buy") + " · Esc Return · Gold " + game.dungeon.gold, 120, 475);
  }
  context.restore();
}
