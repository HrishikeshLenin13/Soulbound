const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  const modes = ["title", "paused", "settings", "cosmetics", "records", "gameover", "victory"];
  return modes.every(mode => menuActions({...game, mode}).every(([label, key]) =>
    typeof label === "string" && label.length && typeof key === "string")) &&
    menuActions({...game, mode: "playing"}).length === 0;
})()`), true);
console.log("Native menu action checks passed.");
