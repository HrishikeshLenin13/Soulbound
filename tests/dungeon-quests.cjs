const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  game.runType = "dungeon"; resetRun(42);
  const d = game.dungeon;
  if (SANCTUARY_NPCS.length !== 5 || DUNGEON_QUESTS.length !== 15) return false;
  if (!acceptDungeonQuest(d.quests, 0) || claimDungeonQuest(d, 0)) return false;
  for (let i = 0; i < 3; i++) recordDungeonEvent("kills");
  const gold = d.gold;
  return questProgress(d.quests, 0) === 3 && claimDungeonQuest(d, 0) &&
    !claimDungeonQuest(d, 0) && d.gold === gold + 20;
})()`), true);
assert.equal(run(`(() => {
  const d = game.dungeon; d.gold = 0;
  const before = JSON.stringify(d.inventory);
  if (buyDungeonItem(d, 0, 0) || JSON.stringify(d.inventory) !== before) return false;
  d.gold = 200;
  const price = dungeonShopPrice(dungeonShopStock(d, 0)[0]);
  return buyDungeonItem(d, 0, 0) && d.gold === 200 - price && !buyDungeonItem(d, 0, 0);
})()`), true);
const g = createGame();
g.run("game.runType = 'dungeon'; resetRun(42)"); g.key("f");
assert.equal(g.run("game.mode"), "dialogue");
g.key("Enter"); assert.equal(g.run("game.mode"), "quests");
g.key("Escape"); assert.equal(g.run("game.mode"), "playing");
assert.equal(g.run(`(() => {
  const d = game.dungeon;
  acceptDungeonQuest(d.quests, 14);
  enterDungeonRoom(d.final, null);
  game.enemies = [];
  finishDungeonEncounter();
  return game.mode === "victory" && d.quests.claimed.includes(14) &&
    d.cashOut === d.gold * 5 && !claimDungeonQuest(d, 14);
})()`), true);
console.log("Sanctuary, quest and merchant checks passed.");
