const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");

for (const fps of [30, 60, 144]) {
  const game = createGame();
  game.key("Enter");
  game.key("d");
  for (let frame = 0; frame <= fps; frame++) game.run("gameLoop(" + frame * 1000 / fps + ")");
  const x = game.run("game.player.x");
  assert.ok(x > 680 && x < 700, fps + " fps movement");
  game.key("p");
  assert.equal(game.run("game.mode"), "paused");
  game.key("d");
  game.key("p");
  assert.equal(game.run("Boolean(keys.d)"), false);
}

const game = createGame();
game.key("Enter");
assert.equal(game.run("segmentHitsCircle(0, 0, 100, 0, 50, 0, 2)"), true);
assert.equal(game.run("segmentHitsCircle(0, 0, 100, 0, 50, 5, 2)"), false);
assert.equal(game.run("segmentHitsCircle(0, 0, 0, 0, 0, 0, 2)"), true);
assert.equal(game.run(`(() => {
  const p = game.player;
  const swing = swordAttack(p, p.x + 100, p.y);
  swing.previousProgress = 0.2;
  swing.progress = 0.3;
  return checkSwordHit(swing, { x: p.x + 40, y: p.y, radius: 1 }, p);
})()`), false, "early sweep cannot hit the center of the arc");
assert.equal(game.run(`(() => {
  const p = game.player;
  const swing = p.swing;
  swing.previousProgress = 0.48;
  swing.progress = 0.52;
  return checkSwordHit(swing, { x: p.x + 40, y: p.y, radius: 5 }, p);
})()`), true);
game.run("game.player.gainExperience(300); updatePlaying(1/120)");
let blessings = 0;
while (game.run("game.mode") === "upgrade") {
  game.key("1");
  game.run("updatePlaying(1/120)");
  blessings++;
  assert.ok(blessings < 20);
}
assert.ok(blessings >= 2);
for (let form = 0; form < 3; form++) {
  assert.equal(game.run(`(() => {
    const boss = new Boss(100, 100, ${form});
    boss.spawnDelay = 0;
    boss.health = boss.maxHealth * 0.2;
    boss.update(1/120, game.player, worldState());
    return boss.phase;
  })()`), 3);
}
assert.equal(game.run("chooseUpgrades().map(x => x.id).length"), 3);
console.log("Gameplay regression checks passed at 30, 60 and 144 fps.");

const content = createGame(42);
content.key("c");
content.key("Enter");
assert.equal(content.run("game.enemies[0].maxHealth"), 50);
assert.equal(content.run("game.enemies[0].score"), 150);
assert.equal(content.run(`(() => {
  const enemy = new Enemy(100, 100, "spitter", 4);
  enemy.spawnDelay = 0;
  enemy.attackAngle = 0;
  enemy.attack(game.player, worldState());
  enemy.state = "recover";
  enemy.timer = 1;
  enemy.update(0.3, game.player, worldState());
  return game.projectiles.length;
})()`), 2);
content.run('applyUpgrade(game.player, UPGRADE_OPTIONS.find(x => x.id === "flux"))');
assert.equal(content.run("game.player.blastDamage"), 36);
content.run('unlockAchievement("chain")');
assert.equal(content.storage.get("soulbound-achievements"), '["chain"]');

assert.equal(game.run(`(() => {
  const boss = new Boss(100, 100, 0);
  boss.spawnDelay = 0;
  boss.takeHit(10000);
  const thresholdHealth = boss.health;
  boss.takeHit(10000);
  if (boss.health !== thresholdHealth) return false;
  boss.update(1/120, game.player, worldState());
  const before = boss.health;
  boss.takeHit(10000);
  return boss.phase === 2 && boss.health === before;
})()`), true, "boss phase transitions cannot be skipped");

content.run("beginWave(6)");
assert.equal(content.run("new Set(game.enemies.map(enemy => enemy.type)).size"), 6);

content.run('localStorage.setItem(CHALLENGE_SCORE_KEY, "1234")');
content.key("c"); // Active runs cannot change the selected difficulty.
assert.equal(content.run("game.challenge"), true);
const scores = createGame();
scores.run('localStorage.setItem(CHALLENGE_SCORE_KEY, "1234")');
scores.key("c");
assert.equal(scores.run("game.highScore"), 1234);
scores.key("c");
assert.equal(scores.run("game.highScore"), 0);
