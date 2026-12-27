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
    angle,
    range: player.swordRange,
    arc: player.swordArc * (finisher ? 1.2 : 1),
    damage: Math.round(player.damage * (finisher ? 1.65 : 1)),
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
  if (!swing || swing.progress < 0.18 || swing.progress > 0.92) {
    return false;
  }

  const dx = enemy.x - player.x;
  const dy = enemy.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > swing.range + enemy.radius) {
    return false;
  }

  const angle = Math.atan2(dy, dx);
  return Math.abs(angleDiff(angle, swing.angle)) <= swing.arc / 2 + 0.12;
}

function awardDefeat(target, player, world) {
  world.combo = (world.combo || 0) + 1;
  world.comboTimer = 2.4;
  const multiplier = 1 + Math.min(4, Math.floor((world.combo - 1) / 3)) * 0.25;
  const gained = Math.round(target.score * multiplier);
  player.gainEnergy(target.energy);
  const leveled = player.gainExperience(target.xp);
  world.score += gained;
  spawnParticles(world.particles, target.x, target.y, 22, "#a78bfa");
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
  if (!attack || attack.hitIds.has(target)) {
    return null;
  }

  attack.hitIds.add(target);
  const defeated = target.takeHit(attack.damage);
  if (attack.angle !== undefined && target.type !== "boss") {
    const force = attack.finisher ? 48 : 20;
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

function resolveProjectileHits(projectiles, enemies, player, world) {
  for (const projectile of projectiles) {
    if (projectile.life <= 0) continue;

    if (projectile.owner === "player") {
      for (const enemy of enemies) {
        if (!enemy.alive) continue;
        const dist = Math.hypot(enemy.x - projectile.x, enemy.y - projectile.y);
        if (dist <= enemy.radius + projectile.radius) {
          const defeated = enemy.takeHit(projectile.damage);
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
      const dist = Math.hypot(player.x - projectile.x, player.y - projectile.y);
      if (dist <= player.radius + projectile.radius) {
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
