function swordAttack(player, targetX, targetY) {
  if (player.attackTimer > 0 || player.swing) {
    return null;
  }

  const angle = Math.atan2(targetY - player.y, targetX - player.x);
  player.aimAngle = angle;
  player.attackTimer = player.attackCooldown;
  player.attackChain = player.chainTimer > 0 ? (player.attackChain % 3) + 1 : 1;
  player.chainTimer = 0.65;
  const finisher = player.attackChain === 3;
  player.swing = {
    finisher,
    spiritGranted: false,
    direction: player.attackChain === 2 ? -1 : 1,
    previousProgress: 0,
    angle,
    range: player.swordRange,
    arc: player.swordArc * (finisher ? 1.2 + (player.bladeStage === "Ascended Blade" ? 0.2 : 0) : 1),
    damage: Math.round(player.damage * (finisher ? 1.65 * Math.pow(1.15, player.upgrades.resonance || 0) : 1)),
    duration: player.swingDuration,
    remaining: player.swingDuration,
    progress: 0,
    hitIds: new Set(),
  };
  return player.swing;
}

function angleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function checkSwordHit(swing, enemy, player) {
  if (!swing) return false;
  const previous = swing.previousProgress ?? swing.progress;
  const start = Math.max(0.18, previous);
  const end = Math.min(0.92, swing.progress);
  if (start > end) return false;

  const dx = enemy.x - player.x;
  const dy = enemy.y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance > swing.range + enemy.radius) return false;
  if (distance <= enemy.radius) return true;

  // Sweep the blade through the active portion of this simulation step.
  const direction = swing.direction || 1;
  const first = swing.angle + direction * swing.arc * (start - 0.5);
  const last = swing.angle + direction * swing.arc * (end - 0.5);
  const angle = Math.atan2(dy, dx);
  const margin = Math.asin(Math.min(1, enemy.radius / distance));
  const relative = angleDiff(angle, (first + last) / 2);
  return Math.abs(relative) <= Math.abs(last - first) / 2 + margin;
}

function awardDefeat(target, player, world) {
  world.combo = (world.combo || 0) + 1;
  world.comboTimer = 2.4;
  const multiplier = 1 + Math.min(4, Math.floor((world.combo - 1) / 3)) * 0.25;
  const gained = Math.round(target.score * multiplier);
  player.gainEnergy(target.energy + (player.upgrades.siphon || 0) * 4);
  const leveled = player.gainExperience(target.xp);
  world.score += gained;
  spawnParticles(world.particles, target.x, target.y, 22, "#a78bfa");
  if (target.deathEffect) target.deathEffect(world);
  if (world.particles.length < 400) {
    world.particles.push(new ImpactRing(target.x, target.y, target.color, target.radius));
  }
  if (world.shards) {
    world.shards.push({
      x: target.x,
      y: target.y,
      energy: 4,
      life: 6,
    });
  }
  if (world.combo >= 3) {
    spawnDamageNumber(world.floaters, target.x, target.y - 22, `${world.combo} COMBO`, "#67e8f9");
  }
  if (leveled) {
    spawnDamageNumber(world.floaters, player.x, player.y - 28, "LEVEL UP", "#c4b5fd");
    spawnParticles(world.particles, player.x, player.y, 20, "#22d3ee");
  }
}

function resolveHit(attack, target, player, world) {
  if (!attack || !target.alive || target.spawnDelay > 0 || target.phaseBreak > 0 || attack.hitIds.has(target)) {
    return null;
  }

  attack.hitIds.add(target);
  const defeated = target.takeHit(attack.damage, player.x, player.y);
  if (attack.finisher && !attack.spiritGranted && player.bladeStage !== "Dormant Blade") {
    player.gainEnergy(6);
    attack.spiritGranted = true;
    if (player.bladeStage === "Eternal Blade") {
      // The first finisher hit releases a separate close-range shockwave.
      for (const enemy of world.enemies) {
        if (enemy !== target && enemy.alive && Math.hypot(enemy.x - player.x, enemy.y - player.y) < 125 + enemy.radius) {
          resolveHit({ damage: 24, hitIds: new Set() }, enemy, player, world);
        }
      }
      if (world.particles.length < 400) world.particles.push(new ImpactRing(player.x, player.y, player.swordColor, 60));
    }
  }
  if (attack.angle !== undefined && target.type !== "boss") {
    const stage = BLADE_ORDER.indexOf(player.bladeStage);
    const force = attack.finisher ? 40 + stage * 8 : 20;
    target.x = Math.max(target.radius, Math.min(world.canvas.width - target.radius, target.x + Math.cos(attack.angle) * force));
    target.y = Math.max(target.radius, Math.min(world.canvas.height - target.radius, target.y + Math.sin(attack.angle) * force));
  }
  spawnDamageNumber(world.floaters, target.x, target.y - target.radius, attack.damage, "#fde68a");
  spawnParticles(world.particles, target.x, target.y, defeated ? 16 : 8, target.color || "#22d3ee");
  startScreenShake(defeated ? 7 : 3.5, defeated ? 0.14 : 0.08);
  if (defeated) playKillSound();
  else playHitSound();

  if (!defeated) {
    return { defeated: false };
  }

  awardDefeat(target, player, world);
  return { defeated: true, score: target.score };
}

function segmentHitsCircle(x1, y1, x2, y2, cx, cy, radius) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lengthSquared)) : 0;
  return (x1 + t * dx - cx) ** 2 + (y1 + t * dy - cy) ** 2 <= radius ** 2;
}

function projectileHitsCircle(projectile, target) {
  return segmentHitsCircle(projectile.previousX ?? projectile.x, projectile.previousY ?? projectile.y,
    projectile.x, projectile.y, target.x, target.y, target.radius + projectile.radius);
}

function resolveProjectileHits(projectiles, enemies, player, world) {
  for (const projectile of projectiles) {
    if (projectile.life <= 0) continue;

    if (projectile.owner === "player") {
      for (const enemy of enemies) {
        if (!enemy.alive) continue;
        if (enemy.spawnDelay > 0 || enemy.phaseBreak > 0) continue;
        if (projectileHitsCircle(projectile, enemy)) {
          const defeated = enemy.takeHit(projectile.damage, projectile.previousX ?? projectile.x, projectile.previousY ?? projectile.y);
          spawnDamageNumber(world.floaters, enemy.x, enemy.y - enemy.radius, projectile.damage, "#67e8f9");
          spawnParticles(world.particles, projectile.x, projectile.y, 10, "#22d3ee");
          if (defeated) playKillSound();
          else playHitSound();
          projectile.life = 0;
          if (defeated) {
            awardDefeat(enemy, player, world);
          }
          break;
        }
      }
    } else if (projectile.owner === "enemy") {
      if (projectileHitsCircle(projectile, player)) {
        if (player.takeDamage(projectile.damage)) {
          startScreenShake(5, 0.12);
          spawnParticles(world.particles, player.x, player.y, 8, "#fb7185");
        }
        projectile.life = 0;
      }
    }
  }
}

function updateProjectiles(projectiles, canvas, deltaTime) {
  for (const projectile of projectiles) {
    projectile.previousX = projectile.x;
    projectile.previousY = projectile.y;
    projectile.x += projectile.vx * deltaTime;
    projectile.y += projectile.vy * deltaTime;
    projectile.life -= deltaTime;
    if (
      projectile.x < -20 ||
      projectile.y < -20 ||
      projectile.x > canvas.width + 20 ||
      projectile.y > canvas.height + 20
    ) {
      projectile.life = 0;
    }
  }
}

function drawProjectiles(context, projectiles) {
  for (const projectile of projectiles) {
    if (projectile.life <= 0) continue;
    context.save();
    context.shadowColor = projectile.color;
    context.shadowBlur = 14;
    context.fillStyle = projectile.color;
    context.beginPath();
    context.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}
