function dash(player, keys, stick = null) {
  if (player.dashCooldown > 0 || player.dashTimer > 0 || player.health <= 0 || !cancelAwakeningAttack(player,true)) {
    return false;
  }

  let dirX = 0;
  let dirY = 0;
  if (keys.w || keys.arrowup) dirY -= 1;
  if (keys.s || keys.arrowdown) dirY += 1;
  if (keys.a || keys.arrowleft) dirX -= 1;
  if (keys.d || keys.arrowright) dirX += 1;

  if (!dirX && !dirY && stick) { dirX = stick.x; dirY = stick.y; }
  const magnitude = Math.hypot(dirX, dirY);
  if (magnitude > 0) {
    player.dashDir = { x: dirX / magnitude, y: dirY / magnitude };
  } else {
    player.dashDir = {
      x: Math.cos(player.aimAngle),
      y: Math.sin(player.aimAngle),
    };
  }

  recordReplayMetric("ability:dash");
  player.dashTimer = 0.14;
  const dashReduction = Math.min(.4, (player.gear.dash || 0) + (player.skillBonuses.dash || 0));
  player.dashCooldown = 0.9 * Math.pow(0.9, player.upgrades.stride || 0) * (1 - dashReduction);
  player.invulnTimer = Math.max(player.invulnTimer, 0.18);
  return true;
}

function castEnergyBlast(player, targetX, targetY, projectiles) {
  const cost = Math.max(5, player.blastCost - (player.skillBonuses.energyCost || 0));
  if (player.energy < cost || player.health <= 0 || player.blastCooldown > 0) {
    return false;
  }

  player.energy -= cost;
  recordLabSpend(cost);
  recordReplayMetric("ability:blast");
  player.blastCooldown = 0.22;
  const angle = Math.atan2(targetY - player.y, targetX - player.x);
  const stage = BLADE_ORDER.indexOf(player.bladeStage);
  // Each transformation changes the blast's firing pattern.
  const pattern=player.loadout?.blast;
  const offsets = pattern==="lance"?[0]:pattern==="scatter"?[-.3,0,.3]:
    [[0], [-0.13, 0.13], [-0.24, 0, 0.24], [-0.36, -0.18, 0, 0.18, 0.36]][stage];
  const rangedToken = {counted:false};
  for (const offset of offsets) {
    const direction = angle + offset;
    projectiles.push({
      x: player.x + Math.cos(direction) * (player.radius + 8),
      y: player.y + Math.sin(direction) * (player.radius + 8),
      vx: Math.cos(direction) * (pattern==="lance"?600:pattern==="scatter"?380:460),
      vy: Math.sin(direction) * (pattern==="lance"?600:pattern==="scatter"?380:460),
      radius: 8 + stage,
      damage: Math.round(player.blastDamage / Math.sqrt(offsets.length)),
      life: pattern==="lance"?.9:pattern==="scatter"?.55:1.15,
      owner: "player",
      source: "spirit-blast", rangedToken,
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
  player.transformTimer = 0.6;
  player.applyBladeStats();
  player.energy = Math.min(player.maxEnergy, player.energy + 20);
  return true;
}

function castUltimate(player, enemies, world) {
  if (player.energy < Math.max(60, 80 - (player.upgrades.ultimate || 0) * 10 - (player.skillBonuses.ultimate || 0))) return false;
  const cost=Math.max(60, 80 - (player.upgrades.ultimate || 0) * 10 - (player.skillBonuses.ultimate || 0));
  player.energy -= cost; recordLabSpend(cost);
  for (const enemy of enemies) {
    if (enemy.alive && Math.hypot(enemy.x - player.x, enemy.y - player.y) < 220) {
      resolveHit({ damage: 65 + player.level * 4, hitIds: new Set() }, enemy, player, world);
    }
  }
  spawnParticles(world.particles, player.x, player.y, 50, player.swordColor);
  startScreenShake(12, 0.3);
  return true;
}
