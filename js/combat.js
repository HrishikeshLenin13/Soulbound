function swordAttack(player, targetX, targetY, charged = false) {
  if (player.attackTimer > 0 || player.swing || player.awakening?.recovery > 0) {
    return null;
  }

  const angle = Math.atan2(targetY - player.y, targetX - player.x);
  player.aimAngle = angle;
  player.attackTimer = player.attackCooldown;
  const chainWindow = player.chainTimer;
  player.attackChain = chainWindow > 0 ? (player.attackChain % 3) + 1 : 1;
  const timing = player.attackChain === 1 ? "opening" : chainWindow >= 0.25 ? "quick" : "delayed";
  player.chainTimer = 0.65;
  const finisher = player.attackChain === 3;
  const critical = combatRandom() < Math.min(0.45, 0.05 + (activeAwakening(player)?.passive === "critical" ? .08 : 0) + (player.upgrades.precision || 0) * 0.06 + (player.gear.crit || 0) + (player.skillBonuses.crit || 0) + (player.buildSynergies?.crit || 0));
  const counter = player.counterTimer > 0 && (!Number.isFinite(player.counterAngle) ||
    Math.abs(angleDiff(angle, player.counterAngle)) < Math.PI / 2);
  let damage = player.damage;
  // Add low-health bonuses together so stacked risk builds stay bounded.
  damage *= 1 + (player.upgrades.risk || 0) * 0.18 +
    (player.health < player.maxHealth / 2 ? (player.upgrades.fury || 0) * 0.2 : 0);
  if (charged) damage *= 1.7 + (player.upgrades.charge || 0) * 0.2;
  if (counter) {
    damage *= 1.4 + (activeAwakening(player)?.passive === "counter" ? .2 : 0) + (player.upgrades.counter || 0) * 0.25 + (player.gear.counter || 0) + (player.skillBonuses.counter || 0);
    player.counterTimer = 0;
  }
  if (critical) damage *= 1.5 + (player.upgrades.ruin || 0) * 0.25;
  player.swing = {
    finisher,
    timing,
    charged,
    dashAttack: player.dashTimer > 0,
    critical,
    counter,
    spiritGranted: false,
    direction: player.attackChain === 2 ? -1 : 1,
    previousProgress: 0,
    phase:"startup",
    angle,
    range: player.swordRange,
    arc: player.swordArc * (finisher ? 1.2 + (player.bladeStage === "Ascended Blade" ? 0.2 : 0) : 1) *
      (timing === "delayed" ? 1.15 : 1),
    damage: Math.round(damage * (finisher ? 1.65 * (1 + 0.15 * (player.upgrades.resonance || 0)) : 1) *
      (timing === "quick" ? 0.95 : timing === "delayed" ? 1.15 : 1)),
    duration: player.swingDuration,
    remaining: player.swingDuration,
    progress: 0,
    hitIds: new Set(),
  };
  const result = awakeningSwing(player, player.swing);
  if (!result) { player.swing = null; player.attackTimer = 0; }
  else recordReplayMetric("swings");
  return result;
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
  const start = Math.max(COMBAT_TIMING.startup, previous);
  const end = Math.min(COMBAT_TIMING.activeEnd, swing.progress);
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
  if (target.burnTimer > 0 && player.upgrades.inferno) {
    for (const enemy of world.enemies) {
      if (enemy !== target && enemy.alive && Math.hypot(enemy.x - target.x, enemy.y - target.y) < 75) {
        resolveHit({ damage: 15, hitIds: new Set() }, enemy, player, world);
      }
    }
  }
  player.health = Math.min(player.maxHealth, player.health + (player.upgrades.mend || 0) * 3 + (player.skillBonuses.healOnKill || 0));
  if (typeof game !== "undefined") {
    game.profile.kills++;
    if (target.type === "boss") {
      recordAwakeningEvent("boss", player.awakening?.id);
      recordUnique(game.profile.bosses, target.name);
      saveProfile(game.profile);
    }
  }
  world.combo = (world.combo || 0) + 1;
  world.comboTimer = 2.4;
  const multiplier = 1 + Math.min(4, Math.floor((world.combo - 1) / 3)) * 0.25;
  const gained = Math.round(target.score * multiplier);
  player.gainEnergy(target.energy + (player.upgrades.siphon || 0) * 4);
  if (game.dungeon) { dropDungeonLoot(target); recordDungeonEvent("kills"); }
  const leveled = player.gainExperience(Math.round(target.xp * (1 + (player.upgrades.harvest || 0) * 0.15)));
  world.score += gained;
  spawnParticles(world.particles, target.x, target.y, 22, "#a78bfa");
  if (target.deathEffect) target.deathEffect(world);
  if (target.role && world.particles.length < 400) {
    world.particles.push(new RoleDeathEffect(target.x, target.y, target.color, target.role, target.radius));
  }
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

let combatResolutionDepth=0;
function resolveHit(attack,target,player,world) {
  if(combatResolutionDepth>=4)return null;
  combatResolutionDepth++;
  try{return resolveHitInternal(attack,target,player,world);}
  finally{combatResolutionDepth--;}
}
function resolveHitInternal(attack, target, player, world) {
  if (!attack || !target.alive || target.spawnDelay > 0 || target.phaseBreak > 0 || attack.hitIds.has(target)) {
    return null;
  }

  attack.hitIds.add(target);
  let damage = attack.damage;
  if (attack.awakeningSecondary && target.type === "boss") damage *= Math.max(.65, 1 - (target.phase || 1) * .1);
  if (target.slowTimer > 0) damage *= 1 + (player.upgrades.shatter || 0) * 0.2 +
    (attack.finisher ? (player.upgrades.glacier || 0) * 0.3 : 0);
  damage = bossCombatDamage(target,attack,combatGuardDamage(attack,target,player,Math.round(damage)));
  const beforeHealth=target.health;
  const defeated = target.takeHit(damage, player.x, player.y, attack);
  const warMetrics=game.worldRun?.kind==="war"?game.worldRun.metrics:null;
  if(warMetrics){warMetrics.dealt+=Math.max(0,beforeHealth-target.health);if(defeated)warMetrics.kills++;}
  recordReplayMetric("damage",Math.max(0,beforeHealth-target.health));
  if(attack.angle!==undefined&&!attack.replayHitRecorded){
    attack.replayHitRecorded=true;recordReplayMetric("landed");
  }
  if(!defeated)applyCombatImpact(attack,target,player);
  if(attack.angle!==undefined)spawnSwordImpact(world.particles,target.x,target.y,attack.angle,player.swordColor,attack.critical);
  const swordHit = attack.angle !== undefined;
  if(swordHit&&attack.finisher&&game.training?.lab)game.training.lab.finishers++;
  if(swordHit && game.runType==="training" && game.training) {
    game.training.lastTiming=attack.timing||"opening";
    game.training.feedbackTime=1.5;
  }
  if (swordHit) {awakeningOnHit(player, target, attack, world);warTechniqueOnHit(attack,target,player,world);}
  if (swordHit) {
    player.gainEnergy((player.upgrades.surge || 0) * 2);
    const element = player.element;
    if (element === "ember" || player.upgrades.ember) {
      target.burnTimer = 2;
      target.burnTick = 0.5;
      target.burnDamage = (3 * (player.upgrades.ember || 1)) * (1 + (player.upgrades.burnamp || 0) * 0.4);
    }
    if (element === "frost" || player.upgrades.frost) {
      target.slowTimer = 1.5;
      target.slowFactor = Math.min(0.6, 0.15 * (player.upgrades.frost || 1) + (player.buildSynergies?.frost || 0));
    }
    if (element === "storm" || player.upgrades.storm) {
      let remaining = player.upgrades.thunder ? 3 : 1;
      for (const enemy of world.enemies) {
        if (remaining <= 0) break;
        if (enemy !== target && enemy.alive && Math.hypot(enemy.x - target.x, enemy.y - target.y) < 110) {
          remaining--;
          resolveHit({ damage: 8 + (player.upgrades.conduit || 0) * 6, hitIds: new Set() }, enemy, player, world);
        }
      }
    }
  }
  if (attack.finisher && !attack.spiritGranted && player.bladeStage !== "Dormant Blade") {
    player.gainEnergy(6);
    attack.spiritGranted = true;
    if (player.bladeStage === "Awakened Blade") {
      // A landed finisher refunds part of the dash recovery.
      player.dashCooldown = Math.max(0, player.dashCooldown - 0.25);
    }
    if (player.bladeStage === "Ascended Blade") {
      const angle = attack.angle;
      world.projectiles.push({
        x: player.x + Math.cos(angle) * player.swordRange,
        y: player.y + Math.sin(angle) * player.swordRange,
        vx: Math.cos(angle) * 360, vy: Math.sin(angle) * 360,
        radius: 12, damage: Math.round(attack.damage * 0.35),
        life: 0.55, owner: "player", color: player.swordColor,
      });
    }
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
  // Frost and ember consume one another into a bounded steam burst in war.
  if(game.worldRun?.kind==="war"&&target.alive&&target.burnTimer>0&&target.slowTimer>0&&!(target.steamCooldown>0)){
    target.burnTimer=0;target.steamCooldown=3;
    resolveHit({damage:8,hitIds:new Set(),awakeningSecondary:true},target,player,world);
  }
  if(attack.critical&&!settings.reducedMotion&&world.particles.length<PARTICLE_POOL_LIMIT){
    world.particles.push(new ImpactRing(target.x,target.y,"#ffe296",target.radius+7));
  }
  spawnDamageNumber(world.floaters, target.x, target.y - target.radius, attack.critical ? "CRIT " + damage : damage, "#fde68a");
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
  // Small encounters are faster without building an index.
  const indexed=enemies.length>=32 && projectiles.length>=3;
  if(indexed)projectileEnemyIndex.build(enemies);
  for (const projectile of projectiles) {
    if (projectile.life <= 0) continue;

    if (projectile.owner === "player") {
      const candidates=indexed?projectileEnemyIndex.queryShot(projectile):null;
      const count=candidates?candidates.length:enemies.length;
      for(let i=0;i<count;i++){
        const enemy=enemies[candidates?candidates[i]:i];
        if (!enemy.alive) continue;
        if (enemy.spawnDelay > 0 || enemy.phaseBreak > 0) continue;
        if (projectileHitsCircle(projectile, enemy)) {
          if (["radiant","spirit-blast"].includes(projectile.source) && !projectile.rangedToken?.counted) {
            recordAwakeningEvent("ranged", player.awakening?.id);
            if(projectile.rangedToken)projectile.rangedToken.counted=true;
          }
          const beforeHealth=enemy.health;
          const defeated = enemy.takeHit(projectile.damage, projectile.previousX ?? projectile.x, projectile.previousY ?? projectile.y);
          recordReplayMetric("damage",Math.max(0,beforeHealth-enemy.health));
          const metrics=game.worldRun?.kind==="war"?game.worldRun.metrics:null;
          if(metrics){metrics.dealt+=Math.max(0,beforeHealth-enemy.health);if(defeated)metrics.kills++;}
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
      if(interceptWarProjectile(projectile))continue;
      if (projectileHitsCircle(projectile, player)) {
        if (player.takeDamage(projectile.damage, projectile.source || "enemy projectile", projectile)) {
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
      projectile.x > GAME_WIDTH + 20 ||
      projectile.y > GAME_HEIGHT + 20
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
