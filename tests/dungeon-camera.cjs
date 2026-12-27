const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  game.runType = "dungeon"; resetRun(42);
  game.player.x = 900; game.player.y = 480;
  updateDungeonCamera(1, true);
  const c = game.dungeon.camera, point = dungeonScreenToWorld(480, 270);
  if (c.zoom <= 1 || point.x <= 480 || c.x < 0 || c.y < 0) return false;
  settings.reducedMotion = true; updateDungeonCamera(1);
  const flat = dungeonScreenToWorld(480, 270);
  return c.zoom === 1 && flat.x === 480 && flat.y === 270;
})()`), true);
console.log("Dungeon camera and reduced-motion checks passed.");
