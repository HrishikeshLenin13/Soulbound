function dash(player, keys) {
  if (player.dashCooldown > 0 || player.dashTimer > 0 || player.health <= 0) {
    return false;
  }

  let dirX = 0;
  let dirY = 0;
  if (keys.w || keys.arrowup) dirY -= 1;
  if (keys.s || keys.arrowdown) dirY += 1;
  if (keys.a || keys.arrowleft) dirX -= 1;
  if (keys.d || keys.arrowright) dirX += 1;

  const magnitude = Math.hypot(dirX, dirY);
  if (magnitude > 0) {
    player.dashDir = { x: dirX / magnitude, y: dirY / magnitude };
  } else {
    player.dashDir = {
      x: Math.cos(player.aimAngle),
      y: Math.sin(player.aimAngle),
    };
  }

  player.dashTimer = 0.14;
  player.dashCooldown = 0.9 * Math.pow(0.9, player.upgrades.stride || 0);
  player.invulnTimer = Math.max(player.invulnTimer, 0.18);
  return true;
}

function castEnergyBlast(player, targetX, targetY, projectiles) {
  if (player.energy < player.blastCost || player.health <= 0 || player.blastCooldown > 0) {
    return false;
  }

  player.energy -= player.blastCost;
  player.blastCooldown = 0.22;
  const angle = Math.atan2(targetY - player.y, targetX - player.x);
  const stage = BLADE_ORDER.indexOf(player.bladeStage);
  // Each transformation changes the blast's firing pattern.
  const offsets = [[0], [-0.13, 0.13], [-0.24, 0, 0.24], [-0.36, -0.18, 0, 0.18, 0.36]][stage];
  for (const offset of offsets) {
    const direction = angle + offset;
    projectiles.push({
      x: player.x + Math.cos(direction) * (player.radius + 8),
      y: player.y + Math.sin(direction) * (player.radius + 8),
      vx: Math.cos(direction) * 460,
      vy: Math.sin(direction) * 460,
      radius: 8 + stage,
      damage: Math.round(player.blastDamage / Math.sqrt(offsets.length)),
      life: 1.15,
      owner: "player",
      color: player.swordColor,
    });
  }
  startScreenShake(3, 0.08);
  return true;
}

function transformWeapon(player) {
  if (!player.canTransform()) {
    return false;
  }

  const nextIndex = BLADE_ORDER.indexOf(player.bladeStage) + 1;
  player.bladeStage = BLADE_ORDER[nextIndex];
  player.applyBladeStats();
  player.energy = Math.min(player.maxEnergy, player.energy + 20);
  return true;
}

const UPGRADE_OPTIONS = [
  { id: "power", label: "Keen edge", description: "+4 sword damage" },
  { id: "vitality", label: "Iron spirit", description: "+20 maximum health and healing" },
  { id: "swift", label: "Wind step", description: "+12 movement speed" },
  { id: "focus", label: "Spirit well", description: "+20 maximum spirit and refill" },
  { id: "flux", label: "Flux blade", description: "+8 blast damage" },
  { id: "stride", label: "Shadow stride", description: "Dash recharges 10% faster" },
  { id: "siphon", label: "Soul siphon", description: "+4 spirit on defeat" },
  { id: "resonance", label: "Resonant edge", description: "Finishers deal 15% more damage" },
];

function chooseUpgrades() {
  const pool = [...UPGRADE_OPTIONS];
  const choices = [];
  while (choices.length < 3) {
    choices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return choices;
}

function applyUpgrade(player, upgrade) {
  player.upgrades[upgrade.id] = (player.upgrades[upgrade.id] || 0) + 1;
  if (upgrade.id === "power") player.applyBladeStats();
  if (upgrade.id === "vitality") {
    player.maxHealth += 20;
    player.health = Math.min(player.maxHealth, player.health + 20);
  }
  if (upgrade.id === "swift") player.speed += 12;
  if (upgrade.id === "flux") player.applyBladeStats();
  if (upgrade.id === "focus") {
    player.maxEnergy += 20;
    player.energy = Math.min(player.maxEnergy, player.energy + 20);
  }
}

function castUltimate(player, enemies, world) {
  if (player.energy < 80) return false;
  player.energy -= 80;
  for (const enemy of enemies) {
    if (enemy.alive && Math.hypot(enemy.x - player.x, enemy.y - player.y) < 220) {
      resolveHit({ damage: 65 + player.level * 4, hitIds: new Set() }, enemy, player, world);
    }
  }
  spawnParticles(world.particles, player.x, player.y, 50, player.swordColor);
  startScreenShake(12, 0.3);
  return true;
}
