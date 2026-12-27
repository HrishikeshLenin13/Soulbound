const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  if (ITEM_CATALOG.length < 25 || new Set(ITEM_CATALOG.map(i => i.id)).size !== ITEM_CATALOG.length) return false;
  if (ITEM_CATALOG.filter(i => EQUIPMENT_SLOTS.includes(i.slot)).length < 25) return false;
  if (new Set(ITEM_CATALOG.map(i => i.rarity)).size !== 5) return false;
  const inv = createInventory();
  addInventoryItem(inv, "ember-katana"); addInventoryItem(inv, "ember-seal");
  equipInventoryItem(inv, 2); equipInventoryItem(inv, 2);
  const bonus = equipmentBonuses(inv);
  if (bonus.attack !== 6 || Math.abs(bonus.blast - .28) > 1e-8) return false;
  const p = new Player(100, 100); p.health = 50;
  return useInventoryItem(inv, 0, p) && p.health === 80 && unequipInventoryItem(inv, "sword");
})()`), true);
assert.equal(run(`(() => {
  const random = dungeonRandom(42), counts = {};
  for (let i = 0; i < 5000; i++) {
    const item = ITEM_BY_ID[rollDungeonLoot(random, 1)];
    counts[item.rarity] = (counts[item.rarity] || 0) + 1;
  }
  return counts[0] > counts[1] && counts[1] > counts[2] && counts[4] > 0;
})()`), true);
console.log("Dungeon equipment and loot checks passed.");
