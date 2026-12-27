const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");

const game = createGame();
game.key("Enter");

// Moving during a telegraph must not redirect a ranged attack.
assert.equal(game.run(`(() => {
  const enemy = new Enemy(200, 200, "orbit");
  const player = game.player;
  enemy.spawnDelay = 0;
  player.x = 300;
  player.y = 200;
  enemy.update(0, player, worldState());
  const locked = enemy.attackAngle;
  player.x = 200;
  player.y = 300;
  enemy.update(enemy.telegraphDuration / 2, player, worldState());
  if (enemy.state !== "telegraph" || enemy.attackAngle !== locked) return false;
  game.projectiles = [];
  enemy.update(enemy.telegraphDuration / 2 + 0.01, player, worldState());
  const shots = game.projectiles;
  return enemy.state === "recover" && shots.length === 3 &&
    Math.abs(Math.atan2(shots[1].vy, shots[1].vx) - locked) < 1e-9;
})()`), true, "orbit volley uses the telegraphed aim");

assert.equal(game.run(`(() => {
  const enemy = new Enemy(200, 200, "duelist");
  const player = game.player;
  enemy.spawnDelay = 0;
  player.x = 230;
  player.y = 200;
  enemy.update(0, player, worldState());
  player.x = 200;
  player.y = 240;
  enemy.update(enemy.telegraphDuration + 0.01, player, worldState());
  return enemy.state === "recover" && enemy.x > 200 && Math.abs(enemy.y - 200) < 1e-9;
})()`), true, "duelist lunge follows the telegraphed aim");

// A later-wave spitter fires its second shot only after the follow-up delay.
assert.equal(game.run(`(() => {
  const enemy = new Enemy(200, 200, "spitter", 4);
  const player = game.player;
  enemy.spawnDelay = 0;
  player.x = 300;
  player.y = 200;
  game.projectiles = [];
  enemy.update(0, player, worldState());
  enemy.update(enemy.telegraphDuration + 0.01, player, worldState());
  if (game.projectiles.length !== 1) return false;
  player.x = 200;
  player.y = 300;
  enemy.update(0.21, player, worldState());
  if (game.projectiles.length !== 1) return false;
  enemy.update(0.02, player, worldState());
  if (game.projectiles.length !== 2) return false;
  const second = game.projectiles[1];
  enemy.update(0.3, player, worldState());
  return game.projectiles.length === 2 &&
    Math.abs(Math.atan2(second.vy, second.vx) - 0.12) < 1e-9;
})()`), true, "spitter follow-up is delayed, aimed from the lock, and fires once");

assert.equal(game.run(`(() => {
  const enemy = new Enemy(200, 200, "spitter", 3);
  enemy.spawnDelay = 0;
  game.projectiles = [];
  enemy.attack(game.player, worldState());
  enemy.state = "recover";
  enemy.timer = enemy.recoverDuration;
  enemy.update(0.3, game.player, worldState());
  return game.projectiles.length === 1;
})()`), true, "early-wave spitters have no follow-up");

// Both projectile owners can hit a target crossed between simulation positions.
for (const owner of ["player", "enemy"]) {
  assert.equal(game.run(`(() => {
    const enemy = new Enemy(300, 200, "shade");
    enemy.spawnDelay = 0;
    const player = game.player;
    player.x = 300;
    player.y = 200;
    player.invulnTimer = 0;
    player.dashTimer = 0;
    const target = ${JSON.stringify(owner)} === "player" ? enemy : player;
    const before = target.health;
    const shot = { x: 250, y: 200, vx: 1000, vy: 0, radius: 5,
      damage: 5, life: 2, owner: ${JSON.stringify(owner)} };
    updateProjectiles([shot], canvas, 0.1);
    if (Math.hypot(shot.x - target.x, shot.y - target.y) <= target.radius + shot.radius) return false;
    resolveProjectileHits([shot], [enemy], player, worldState());
    return shot.life === 0 && target.health === before - 5;
  })()`), true, owner + " projectile hits along its swept path");
}

assert.equal(game.run(`(() => {
  const enemy = new Enemy(300, 225, "shade");
  enemy.spawnDelay = 0;
  const shot = { x: 250, y: 200, vx: 1000, vy: 0, radius: 5,
    damage: 5, life: 2, owner: "player" };
  updateProjectiles([shot], canvas, 0.1);
  resolveProjectileHits([shot], [enemy], game.player, worldState());
  return enemy.health === enemy.maxHealth && shot.life > 0;
})()`), true, "a swept near miss does not collide");

console.log("Enemy behavior regression checks passed.");
