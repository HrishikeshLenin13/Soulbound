const { createGame } = require("./harness.cjs");

const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) seeds.push(1, 2, 3);

const builds = {
  power: ["power", "resonance", "siphon", "flux", "vitality", "stride", "swift", "focus"],
  spirit: ["siphon", "flux", "focus", "resonance", "power", "stride", "swift", "vitality"],
  vitality: ["vitality", "stride", "swift", "power", "resonance", "siphon", "flux", "focus"],
};
const build = process.env.BUILD || "power";
const mode = process.env.MODE || "classic";
if (!["classic", "adventure", "endless"].includes(mode)) throw new Error("Invalid MODE");
if (!builds[build]) throw new Error("BUILD must be power, spirit or vitality");

for (const seed of seeds) {
  const simulation = createGame(seed);
  const result = simulation.run(`(() => {
    game.runType = ${JSON.stringify(mode)};
    game.challenge = ${process.env.CHALLENGE === "1"};
    resetRun();
    settings.volume = 0;
    let elapsed = 0;
    let damage = 0;
    let hits = 0;
    let lastWave = 1;
    let waveStart = 0;
    let waveDamage = 0;
    let lastAction = 0;
    const waves = [];
    const bosses = [];
    const damageBySource = {};
    let lastBoss = null;
    const originalDamage = game.player.takeDamage.bind(game.player);
    game.player.takeDamage = (amount, source = "unknown") => {
      const before = game.player.health;
      const applied = originalDamage(amount, source);
      if (applied) {
        damage += before - game.player.health;
        waveDamage += before - game.player.health;
        hits++;
        damageBySource[source] = (damageBySource[source] || 0) + before - game.player.health;
      }
      return applied;
    };
    const step = 1 / 120;
    while (elapsed < 600 && !["victory", "gameover"].includes(game.mode)) {
      if (game.mode === "upgrade") {
        const preferred = ${JSON.stringify(builds[build])};
        const index = [...game.choices].sort((a, b) => (preferred.includes(a.id) ? preferred.indexOf(a.id) : 100) - (preferred.includes(b.id) ? preferred.indexOf(b.id) : 100))[0];
        applyUpgrade(game.player, index);
        game.mode = "playing";
        continue;
      }
      if (game.runType === "endless" && game.wave > 20) {
        if (lastBoss) bosses.push({ name: lastBoss, cleared: true });
        lastBoss = null;
        break;
      }
      const currentBoss = game.enemies.find(enemy => enemy.type === "boss" && enemy.alive);
      if (game.wave !== lastWave) {
        if (lastBoss) bosses.push({ name: lastBoss, cleared: true });
        lastBoss = null;
        waves.push({ wave: lastWave, seconds: Math.round(elapsed - waveStart), damage: waveDamage });
        lastWave = game.wave;
        waveStart = elapsed;
        waveDamage = 0;
      }
      if (currentBoss) lastBoss = currentBoss.name;
      const player = game.player;
      let nearest = null;
      let distance = Infinity;
      for (const enemy of game.enemies) {
        if (!enemy.alive) continue;
        const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
        if (d < distance) { nearest = enemy; distance = d; }
      }
      if (nearest) {
        mouse.x = nearest.x;
        mouse.y = nearest.y;
        const angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
        const radial = distance > player.swordRange * 0.75 ? 1 : distance < 28 ? -1 : 0;
        const dx = Math.cos(angle) * radial - Math.sin(angle) * 0.65;
        const dy = Math.sin(angle) * radial + Math.cos(angle) * 0.65;
        keys.d = dx > 0.3; keys.a = dx < -0.3;
        keys.s = dy > 0.3; keys.w = dy < -0.3;
        mouse.down = true;
        if (elapsed - lastAction > 0.8) {
          if (player.energy >= 80) castUltimate(player, game.enemies, worldState());
          else if (distance > player.swordRange) castEnergyBlast(player, mouse.x, mouse.y, game.projectiles);
          if (player.health < player.maxHealth * 0.5 && distance < 50) dash(player, keys);
          lastAction = elapsed;
        }
      } else {
        mouse.down = false;
        clearMovementKeys();
      }
      if (player.canTransform()) transformWeapon(player);
      updatePlaying(step);
      elapsed += step;
    }
    waves.push({ wave: lastWave, seconds: Math.round(elapsed - waveStart), damage: waveDamage });
    return { outcome: game.runType === "endless" && game.wave > 20 ? "wave-limit" : game.mode, seconds: Math.round(elapsed), level: game.player.level,
      blade: game.player.bladeStage, score: game.score, damage, hits, waves, damageBySource,
      remainingBossHealth: game.enemies.find(e => e.type === "boss" && e.alive)?.health ?? null,
      bosses: lastBoss ? [...bosses, { name: lastBoss, cleared: game.mode === "victory" }] : bosses };
  })()`);
  console.log(JSON.stringify({ seed, build, mode, ...result }));
}
