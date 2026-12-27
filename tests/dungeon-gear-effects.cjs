const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  game.runType = "dungeon"; resetRun(42);
  const p = game.player, inv = game.dungeon.inventory;
  addInventoryItem(inv, "sun-oath"); addInventoryItem(inv, "dawn-vestment");
  equipInventoryItem(inv, 2); equipInventoryItem(inv, 2);
  applyDungeonEquipment(p, inv);
  const equipped = p.damage === 37 && p.maxHealth === 135 && p.gear.crit === .08;
  applyDungeonEquipment(p, inv);
  const stable = p.maxHealth === 135;
  unequipInventoryItem(inv, "sword"); unequipInventoryItem(inv, "armor");
  applyDungeonEquipment(p, inv);
  return equipped && stable && p.damage === 22 && p.maxHealth === 100;
})()`), true);
console.log("Dungeon combat equipment effects passed.");
