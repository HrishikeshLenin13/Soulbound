const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  resetRun();
  const score = game.score;
  if (!startOptionalHunt() || startOptionalHunt()) return false;
  game.objective.target.alive = false;
  updateOptionalHunt(0.1); updateOptionalHunt(0.1);
  return game.objective.status === "complete" && game.score === score + 250;
})()`), true);
assert.equal(run(`(() => {
  beginWave(2);
  const score = game.score;
  if (!startOptionalHunt()) return false;
  updateOptionalHunt(13);
  game.objective.target.alive = false;
  updateOptionalHunt(1);
  return game.objective.status === "failed" && game.score === score;
})()`), true);
assert.equal(run("beginWave(3); startOptionalHunt()"), false);
console.log("Optional hunt checks passed.");
