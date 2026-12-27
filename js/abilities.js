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
  player.dashCooldown = 0.9;
  player.invulnTimer = Math.max(player.invulnTimer, 0.18);
  return true;
}

function castEnergyBlast(player, targetX, targetY, projectiles) {
  if (player.energy < player.blastCost || player.health <= 0) {
    return false;
  }

  player.energy -= player.blastCost;
  const angle = Math.atan2(targetY - player.y, targetX - player.x);
  projectiles.push({
    x: player.x + Math.cos(angle) * (player.radius + 8),
    y: player.y + Math.sin(angle) * (player.radius + 8),
    vx: Math.cos(angle) * 460,
    vy: Math.sin(angle) * 460,
    radius: player.bladeStage === "Ascended Blade" ? 11 : 8,
    damage: player.blastDamage,
    life: 1.15,
    owner: "player",
    color: player.bladeStage === "Dormant Blade" ? "#93c5fd" : "#22d3ee",
  });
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
