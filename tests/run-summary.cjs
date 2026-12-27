const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const g = createGame();
assert.equal(g.run(`(() => {
  resetRun();
  const p = game.player; p.invulnTimer = 0;
  p.takeDamage(10, "test"); p.takeDamage(10, "ignored");
  return p.damageBySource.test === 10 && !p.damageBySource.ignored;
})()`), true);
g.run("game.mode = 'gameover'");
g.key("u");
assert.equal(g.run("game.showSummary"), true);
g.run("resetRun()");
assert.equal(g.run("!game.showSummary && game.buildHistory.length === 0"), true);
console.log("Run summary checks passed.");
