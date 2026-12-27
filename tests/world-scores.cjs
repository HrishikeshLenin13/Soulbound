const assert=require("node:assert/strict");
const {run,storage}=require("./harness.cjs").createGame();
run('startWorldChallenge(0,123);game.score=500;finishWorldRun(false)');
assert.equal(storage.get("soulbound-world-challenge-0-highscore"),"500");
run('returnToTitle();startWorldChallenge(1,123)');
assert.equal(run("game.highScore"),0);
run('returnToTitle();startWorldChallenge(0,123)');
assert.equal(run("game.highScore"),500);
console.log("World challenge scores are persistent and isolated by mode.");
