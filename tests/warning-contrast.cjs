const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  const strokes = [], dashes = [];
  const ctx = {save() {}, restore() {}, stroke() { strokes.push([this.strokeStyle, this.lineWidth]); },
    setLineDash(dash) { dashes.push(dash.join(",")); }};
  strokeWarningPath(ctx, "#fff");
  return strokes.length === 2 && strokes[0][1] > strokes[1][1] &&
    strokes[0][0] !== strokes[1][0] && dashes[0] === "7,4";
})()`), true);
console.log("Warning contrast checks passed.");
