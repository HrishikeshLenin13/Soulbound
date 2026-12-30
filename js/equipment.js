// Equipment data is shared by loot, the inventory and merchants.
const ITEM_RARITIES = ["common", "uncommon", "rare", "epic", "legendary"];
const ITEM_CATALOG = [
  ["iron-edge", "Iron Edge", "sword", 0, "dawn", {attack: 4}],
  ["reed-fang", "Reed Fang", "sword", 0, "shadow", {speed: .03, attack: 2}],
  ["ember-katana", "Ember Katana", "sword", 1, "ember", {attack: 6, blast: .05}],
  ["moon-sabre", "Moon Sabre", "sword", 2, "dawn", {crit: .06, attack: 5}],
  ["frost-tachi", "Frost Tachi", "sword", 2, "frost", {range: 9, attack: 5}],
  ["night-cleaver", "Night Cleaver", "sword", 3, "shadow", {attack: 12, haste: .08}],
  ["sun-oath", "Sun Oath", "sword", 4, "dawn", {attack: 15, crit: .08}],
  ["leather-wrap", "Leather Wrap", "armor", 0, "shadow", {armor: .04}],
  ["reed-mantle", "Reed Mantle", "armor", 1, "shadow", {speed: .05, armor: .04}],
  ["cinder-coat", "Cinder Coat", "armor", 1, "ember", {health: 12, armor: .04}],
  ["rime-plate", "Rime Plate", "armor", 2, "frost", {armor: .12}],
  ["dawn-vestment", "Dawn Vestment", "armor", 3, "dawn", {health: 25, armor: .1}],
  ["eclipse-mail", "Eclipse Mail", "armor", 4, "shadow", {health: 30, armor: .14}],
  ["copper-charm", "Copper Charm", "accessory", 0, "dawn", {blast: .05}],
  ["fox-knot", "Fox Knot", "accessory", 1, "shadow", {dash: .1}],
  ["ember-seal", "Ember Seal", "accessory", 2, "ember", {blast: .15}],
  ["winter-ring", "Winter Ring", "accessory", 2, "frost", {range: 6, counter: .1}],
  ["duelist-eye", "Duelist Eye", "accessory", 3, "shadow", {crit: .12, haste: .05}],
  ["halo-relic", "Halo Relic", "accessory", 4, "dawn", {blast: .2, counter: .15}],
  ["reed-cutter", "Reed Cutter", "sword", 1, "shadow", {attack: 4, haste: .04}],
  ["frostweave", "Frostweave", "armor", 1, "frost", {armor: .06, health: 6}],
  ["sunward-plate", "Sunward Plate", "armor", 3, "dawn", {armor: .12, health: 18}],
  ["wind-bead", "Wind Bead", "accessory", 0, "shadow", {speed: .03}],
  ["rime-sigil", "Rime Sigil", "accessory", 2, "frost", {range: 5, blast: .08}],
  ["cinder-heart", "Cinder Heart", "accessory", 3, "ember", {blast: .16, haste: .06}],
  ["health-tonic", "Health Tonic", "consumable", 0, "", {heal: 30}],
  ["spirit-tonic", "Spirit Tonic", "consumable", 0, "", {energy: 35}],
  ["greater-tonic", "Greater Tonic", "consumable", 1, "", {heal: 60}],
  ["spirit-draught", "Spirit Draught", "consumable", 2, "", {energy: 70}],
  ["pilgrim-elixir", "Pilgrim Elixir", "consumable", 3, "", {heal: 45, energy: 45}],
  ["phoenix-draught", "Phoenix Draught", "consumable", 4, "", {heal: 100, energy: 100}],
].map(([id, name, slot, rarity, set, stats]) => ({id, name, slot, rarity, set, stats}));

const ITEM_BY_ID = Object.fromEntries(ITEM_CATALOG.map(item => [item.id, item]));
const EQUIPMENT_SLOTS = ["sword", "armor", "accessory"];
const SET_BONUSES = {
  dawn: {health: 10}, shadow: {speed: .04}, ember: {blast: .08}, frost: {range: 5},
};
const BAG_LIMIT = 24;

function createInventory() {
  return {bag: ["health-tonic", "spirit-tonic"], equipped: {sword: null, armor: null, accessory: null}};
}

function rollDungeonLoot(random, depth = 1) {
  const shift = Math.min(10, Math.max(0, depth - 1));
  const weights = [55 - shift, 28, 12 + shift * .5, 4 + shift * .4, 1 + shift * .1];
  let roll = random() * weights.reduce((a, b) => a + b, 0);
  let rarity = weights.length - 1;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) { rarity = i; break; }
  }
  const pool = ITEM_CATALOG.filter(item => item.rarity === rarity);
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))].id;
}

function addInventoryItem(inventory, id) {
  if (!ITEM_BY_ID[id] || inventory.bag.length >= BAG_LIMIT) return false;
  inventory.bag.push(id);
  return true;
}

function equipInventoryItem(inventory, index) {
  const item = ITEM_BY_ID[inventory.bag[index]];
  if (!item || !EQUIPMENT_SLOTS.includes(item.slot)) return false;
  const previous = inventory.equipped[item.slot];
  inventory.bag.splice(index, 1);
  if (previous) inventory.bag.push(previous);
  inventory.equipped[item.slot] = item.id;
  return true;
}

function unequipInventoryItem(inventory, slot) {
  if (!EQUIPMENT_SLOTS.includes(slot) || !inventory.equipped[slot] || inventory.bag.length >= BAG_LIMIT) return false;
  inventory.bag.push(inventory.equipped[slot]);
  inventory.equipped[slot] = null;
  return true;
}

function useInventoryItem(inventory, index, player) {
  const item = ITEM_BY_ID[inventory.bag[index]];
  if (!item || item.slot !== "consumable") return false;
  const heal = item.stats.heal && player.health < player.maxHealth;
  const energy = item.stats.energy && player.energy < player.maxEnergy;
  if (!heal && !energy) return false;
  if (heal) player.health = Math.min(player.maxHealth, player.health + item.stats.heal);
  if (energy) player.gainEnergy(item.stats.energy);
  inventory.bag.splice(index, 1);
  return true;
}

function equipmentBonuses(inventory) {
  const stats = {}, sets = {};
  function add(values) { for (const [key, value] of Object.entries(values)) stats[key] = (stats[key] || 0) + value; }
  for (const slot of EQUIPMENT_SLOTS) {
    const item = ITEM_BY_ID[inventory.equipped[slot]];
    if (!item || item.slot !== slot) continue;
    add(item.stats);
    if (item.set) sets[item.set] = (sets[item.set] || 0) + 1;
  }
  for (const [set, count] of Object.entries(sets)) if (count >= 2 && SET_BONUSES[set]) add(SET_BONUSES[set]);
  return stats;
}

function applyDungeonEquipment(player, inventory) {
  const previousHealth = player.gear.health || 0;
  const bonuses = equipmentBonuses(inventory);
  player.gear = bonuses;
  player.maxHealth += (bonuses.health || 0) - previousHealth;
  player.health = Math.min(player.health, player.maxHealth);
  player.applyBladeStats();
}

function dropDungeonLoot(target) {
  const dungeon = game.dungeon, room = currentDungeonRoom();
  if (!dungeon || !room) return;
  const random = dungeonRandom(dungeon.seed ^ Math.imul(++dungeon.lootRoll, 2654435761));
  if (random() > (target.type === "boss" ? 1 : target.role === "elite" ? .7 : .22)) return;
  if (!room.drops) room.drops = [];
  const id=rollDungeonLoot(random, game.wave);
  room.drops.push({id: game.expedition ? rollForgedItem(id,random) : id, x: target.x, y: target.y});
}

function collectDungeonLoot() {
  const room = currentDungeonRoom();
  if (!room?.drops) return;
  room.drops = room.drops.filter(drop => {
    if (Math.hypot(drop.x - game.player.x, drop.y - game.player.y) > 30) return true;
    if (!addInventoryItem(game.dungeon.inventory, drop.id)) return true;
    spawnDamageNumber(game.floaters, drop.x, drop.y - 20, ITEM_BY_ID[drop.id].name, "#fde68a");
    return false;
  });
}

function inventoryEntries(inventory) {
  const entries = inventory.bag.map((id, index) => ({item: ITEM_BY_ID[id], index, slot: null}));
  for (const slot of EQUIPMENT_SLOTS) {
    if (inventory.equipped[slot]) entries.push({item: ITEM_BY_ID[inventory.equipped[slot]], index: -1, slot});
  }
  return entries;
}

function visibleInventoryEntries(inventory) {
  const entries=inventoryEntries(inventory),filter=game.inventoryFilter||0;
  return entries.filter(e=>filter===0||(filter===1?e.item.slot!=="consumable":e.item.slot==="consumable"));
}
function sortDungeonInventory() {
  const bag=game.dungeon.inventory.bag;
  bag.sort((a,b)=>ITEM_BY_ID[b].rarity-ITEM_BY_ID[a].rarity||ITEM_BY_ID[a].name.localeCompare(ITEM_BY_ID[b].name));
  game.inventoryIndex=0;saveDungeonCheckpoint();
}
function changeInventorySelection(step) {
  const count = visibleInventoryEntries(game.dungeon.inventory).length;
  game.inventoryIndex = count ? (game.inventoryIndex + step + count) % count : 0;
}

function activateInventorySelection(unequip = false) {
  const inventory = game.dungeon.inventory;
  const entry = visibleInventoryEntries(inventory)[game.inventoryIndex];
  if (!entry) return false;
  let changed = false;
  if (entry.slot) {
    if (unequip) changed = unequipInventoryItem(inventory, entry.slot);
  } else if (!unequip) {
    changed = entry.item.slot === "consumable" ? useInventoryItem(inventory, entry.index, game.player) :
      equipInventoryItem(inventory, entry.index);
  }
  if (changed) {
    if (!entry.slot && entry.item.slot !== "consumable" && !unequip) recordDungeonEvent("equip");
    applyDungeonEquipment(game.player, inventory);
    saveDungeonCheckpoint();
    game.inventoryIndex = Math.min(game.inventoryIndex, Math.max(0, visibleInventoryEntries(inventory).length - 1));
  }
  return changed;
}

function describeItemStats(item) {
  if (!item) return "None";
  return Object.entries(item.stats).map(([key, value]) => key + " +" + value).join(" · ");
}

function drawDungeonInventory(context) {
  const inv = game.dungeon.inventory, entries = visibleInventoryEntries(inv);
  const selected = entries[game.inventoryIndex];
  context.save();
  context.fillStyle = "rgba(41,45,50, .97)"; context.fillRect(90, 35, 780, 470);
  context.fillStyle = "#f4f1e8"; context.font = "bold 26px Georgia, serif"; context.textAlign = "left";
  context.fillText("Inventory", 120, 75);
  context.font = "15px sans-serif"; context.fillStyle = "#cbd5e1";
  context.fillText("Gold " + game.dungeon.gold + " · Bag " + inv.bag.length + "/" + BAG_LIMIT + " · " + ["All","Gear","Consumables"][game.inventoryFilter||0], 120, 101);
  const start = Math.max(0, Math.min(game.inventoryIndex - 3, entries.length - 8));
  for (let i = start; i < Math.min(entries.length, start + 8); i++) {
    const entry = entries[i], y = 135 + (i - start) * 37;
    if (i === game.inventoryIndex) { context.fillStyle = "#31264c"; context.fillRect(115, y - 23, 350, 32); }
    context.fillStyle = ["#cbd5e1", "#86efac", "#60a5fa", "#c084fc", "#fbbf24"][entry.item.rarity];
    context.fillText((entry.slot ? "[Equipped] " : "") + entry.item.name, 125, y);
  }
  if (selected) {
    const item = selected.item;
    context.fillStyle = "#f8fafc"; context.fillText(item.name, 490, 145);
    context.fillText(ITEM_RARITIES[item.rarity] + " · " + item.slot, 490, 175);
    context.fillText(describeItemStats(item), 490, 205, 340);
    const equipped = ITEM_BY_ID[inv.equipped[item.slot]];
    if (!selected.slot && equipped) {
      context.fillText("Currently equipped", 490, 245);
      context.fillText(equipped.name, 490, 270);
      context.fillText(describeItemStats(equipped), 490, 295, 340);
    }
    if (item.set) context.fillText("Set: " + item.set + " (2 pieces)", 490, 335);
  }
  context.fillStyle = "#a5f3fc";
  context.fillText("↑ / ↓ Select · Enter Equip / Use · U Unequip · C Forge · S Sort · F Filter · Esc Close", 120, 475);
  context.restore();
}
