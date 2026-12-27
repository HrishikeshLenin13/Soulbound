const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const game = createGame(5);
game.key("2");
game.key("Enter");

assert.equal(game.run("Object.keys(VARIANTS).length"), 14);
assert.equal(game.run(`(() => {
  const shield = createRealmEnemy("thorn", 200, 200, 1);
  shield.spawnDelay = 0; shield.facing = 0;
  const before = shield.health;
  shield.takeHit(20, 300, 200);
  return before - shield.health === 7;
})()`), true, "shield reduces frontal damage");

assert.equal(game.run(`(() => {
  const player = game.player;
  const mender = createRealmEnemy("mender", player.x, player.y, 1);
  const ally = createRealmEnemy("thorn", player.x + 20, player.y, 1);
  game.enemies = [mender, ally];
  ally.health -= 20;
  const before = ally.health;
  mender.attack(player, worldState());
  return ally.health > before;
})()`), true, "mender heals allies");

for (let index = 0; index < 6; index++) {
  assert.equal(game.run(`(() => {
    const boss = createRealmBoss(${index}, 100, 100, 15);
    boss.spawnDelay = 0;
    const player = game.player;
    for (let phase = 1; phase <= 3; phase++) {
      boss.phase = phase;
      boss.beginPattern(player);
      if (boss.state !== "telegraph") return false;
      boss.attack(player, worldState());
    }
    return REALM_BOSSES[${index}].patterns.length >= 3;
  })()`), true, "boss " + index + " patterns");
}
console.log("Expanded enemy and boss checks passed.");
