// Limit simultaneous windups while allowing recovering enemies to release slots.
function canStartEnemyAttack(enemy, enemies, limit = 3) {
  if (enemy.type === "boss") return true;
  let active = 0;
  for (const other of enemies) {
    if (other !== enemy && other.alive && (other.state === "telegraph" || other.state === "charge")) active++;
    if (active >= limit) return false;
  }
  return true;
}

const ENEMY_TYPES = {
  shade: {
    radius: 13,
    speed: 70,
    health: 40,
    damage: 7,
    range: 34,
    telegraph: 0.55,
    recover: 0.7,
    score: 100,
    xp: 12,
    energy: 12,
    color: "#f43f5e",
  },
  hunter: {
    radius: 11,
    speed: 112,
    health: 28,
    damage: 7,
    range: 30,
    telegraph: 0.32,
    recover: 0.4,
    score: 140,
    xp: 16,
    energy: 14,
    color: "#fb923c",
  },
  brute: {
    radius: 20,
    speed: 50,
    health: 92,
    damage: 14,
    range: 42,
    telegraph: 0.72,
    recover: 0.8,
    score: 220,
    xp: 28,
    energy: 20,
    color: "#e11d48",
  },
  spitter: { radius: 13, speed: 65, health: 35, damage: 9, range: 220, telegraph: 0.65, recover: 1.3, score: 170, xp: 18, energy: 12, color: "#c084fc" },
  duelist: { radius: 12, speed: 135, health: 38, damage: 9, range: 30, telegraph: 0.26, recover: 0.65, score: 180, xp: 20, energy: 12, color: "#fbbf24" },
  orbit: { radius: 15, speed: 95, health: 52, damage: 10, range: 130, telegraph: 0.8, recover: 1.1, score: 190, xp: 22, energy: 15, color: "#38bdf8" },
};

class Enemy {
  constructor(x, y, type = "shade", wave = 1) {
    const stats = ENEMY_TYPES[type] || ENEMY_TYPES.shade;
    const scale = 1 + (wave - 1) * 0.12;
    this.x = x;
    this.y = y;
    this.type = type;
    this.wave = wave;
    this.followupTimer = 0;
    this.radius = stats.radius;
    this.speed = stats.speed * (1 + (wave - 1) * 0.04);
    this.maxHealth = Math.round(stats.health * scale);
    this.health = this.maxHealth;
    this.damage = Math.round(stats.damage * (1 + (wave - 1) * 0.08));
    this.attackRange = stats.range + this.radius;
    this.telegraphDuration = stats.telegraph;
    this.recoverDuration = stats.recover;
    this.score = stats.score;
    this.xp = stats.xp;
    this.energy = stats.energy;
    this.color = stats.color;
    this.state = "chase";
    this.timer = 0;
    this.hitFlash = 0;
    this.alive = true;
    this.spawnDelay = 0.85;
    this.facing = 0;
    this.attackAngle = 0;
  }

  update(deltaTime, player, world) {
    this.hitFlash = Math.max(0, this.hitFlash - deltaTime);
    if (this.spawnDelay > 0) {
      this.spawnDelay -= deltaTime;
      return;
    }

    const mind=updateCombatMind(this,player,world,deltaTime);
    if (this.state === "telegraph") {
      this.timer -= deltaTime;
      if (this.timer <= 0) {
        this.attack(player, world);
        this.state = "recover";
        this.timer = this.recoverDuration;
      }
      return;
    }

    if(mind?.guard>0){this.facing=Math.atan2(player.y-this.y,player.x-this.x);return;}
    if (this.state === "recover") {
      if (this.followupTimer > 0) {
        this.followupTimer -= deltaTime;
        if (this.followupTimer <= 0) this.fireVolley(world, 1, this.attackAngle + 0.12);
      }
      this.timer -= deltaTime;
      if (this.timer <= 0) {
        this.state = "chase";
      }
      return;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (mind?.intent==="retreat") {
      const away=Math.hypot(mind.x-this.x,mind.y-this.y)||1;
      this.x+=(mind.x-this.x)/away*this.speed*deltaTime;
      this.y+=(mind.y-this.y)/away*this.speed*deltaTime;
    } else if (this.type === "orbit" || this.type === "spitter") {
      const radial = dist > this.attackRange ? 1 : dist < this.attackRange * 0.65 ? -1 : 0;
      const strafe = this.type === "orbit" ? 0.85 : 0.25;
      this.x += (dx / dist * radial - dy / dist * strafe) * this.speed * deltaTime;
      this.y += (dy / dist * radial + dx / dist * strafe) * this.speed * deltaTime;
    } else {
      const target=mind&&["flank","retreat"].includes(mind.intent)?mind:
        Number.isInteger(this.formationSlot)?worldFormationTarget(this,player,formationTargetScratch):player;
      const tx=target.x-this.x,ty=target.y-this.y,lengthToTarget=Math.hypot(tx,ty)||1;
      let directionX = tx / lengthToTarget;
      let directionY = ty / lengthToTarget;
      // Steer around nearby bodies before the separation pass pushes them apart.
      const neighbors=world.neighborIndex?.queryShot({x:this.x,y:this.y,radius:this.radius+24});
      const neighborCount=neighbors?neighbors.length:world.enemies.length;
      for(let i=0;i<neighborCount;i++){
        const other=world.enemies[neighbors?neighbors[i]:i];
        if (other === this || !other.alive) continue;
        const ox = other.x - this.x;
        const oy = other.y - this.y;
        const clearance = this.radius + other.radius + 24;
        const squared = ox * ox + oy * oy;
        if (squared >= clearance * clearance || ox * directionX + oy * directionY <= 0) continue;
        const side = directionX * oy - directionY * ox >= 0 ? -1 : 1;
        const strength = (1 - Math.sqrt(squared) / clearance) * side * 1.8;
        const oldX = directionX;
        directionX -= directionY * strength;
        directionY += oldX * strength;
      }
      const length = Math.hypot(directionX, directionY) || 1;
      this.x += directionX / length * this.speed * deltaTime;
      this.y += directionY / length * this.speed * deltaTime;
    }
    this.facing = Math.atan2(dy, dx);
    if (world && world.canvas) {
      this.x = Math.min(GAME_WIDTH - this.radius, Math.max(this.radius, this.x));
      this.y = Math.min(GAME_HEIGHT - this.radius, Math.max(this.radius, this.y));
    }

    if (dist <= this.attackRange && canStartEnemyAttack(this, world.enemies)) {
      this.state = "telegraph";
      this.attackAngle = this.facing;
      this.timer = this.telegraphDuration;
    }
  }

  attack(player, world) {
    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    if (this.type === "duelist") {
      const angle = this.attackAngle;
      const step = Math.min(42, Math.max(0, dist - player.radius));
      this.x = Math.max(this.radius, Math.min(GAME_WIDTH - this.radius, this.x + Math.cos(angle) * step));
      this.y = Math.max(this.radius, Math.min(GAME_HEIGHT - this.radius, this.y + Math.sin(angle) * step));
      if (segmentHitsCircle(this.x - Math.cos(angle) * step, this.y - Math.sin(angle) * step, this.x, this.y, player.x, player.y, player.radius + this.radius)) player.takeDamage(this.damage, this.variant || this.name || this.type, this);
      return;
    }
    if (this.type === "spitter" || this.type === "orbit") {
      const count = this.type === "orbit" ? 3 : 1;
      this.fireVolley(world, count, this.attackAngle);
      if (this.type === "spitter" && this.wave >= 4) this.followupTimer = 0.22;
      return;
    }
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    if (dist <= this.attackRange + 6 && Math.abs(angleDiff(angle, this.attackAngle)) < 0.9) {
      if (player.takeDamage(this.damage, this.variant || this.name || this.type, this)) {
        startScreenShake(6, 0.16);
        spawnParticles(world.particles, player.x, player.y, 10, "#fb7185");
      }
    }
  }

  fireVolley(world, count, angle) {
    for (let i = 0; i < count; i++) {
      const direction = angle + (i - (count - 1) / 2) * 0.22;
      world.projectiles.push({ x: this.x, y: this.y, vx: Math.cos(direction) * 190, vy: Math.sin(direction) * 190, radius: 5, damage: this.damage, life: 3, owner: "enemy", source: this.variant || this.name || this.type, color: this.color });
    }
  }

  takeHit(amount) {
    if (!this.alive || this.spawnDelay > 0) return false;
    this.health -= amount;
    this.hitFlash = 0.12;
    if (this.health <= 0) {
      this.alive = false;
      this.health = 0;
      return true;
    }
    return false;
  }

  draw(context, lowDetail = false) {
    context.save();
    context.translate(this.x, this.y);
    if(this.combatMind?.guard>0){
      context.strokeStyle="#fde68a";context.lineWidth=3;context.beginPath();
      context.arc(0,0,this.radius+5,this.facing-.9,this.facing+.9);context.stroke();
    }
    if (this.spawnDelay > 0) {
      context.globalAlpha = 0.4;
    }

    if (this.state === "telegraph") {
      const pulse = 1 - this.timer / this.telegraphDuration;
      context.strokeStyle = `rgba(251, 113, 133, ${0.35 + pulse * 0.5})`;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, this.attackRange, this.attackAngle - 0.9, this.attackAngle + 0.9);
      strokeWarningPath(context, "#fecdd3");
    }

    context.shadowColor = this.color;
    // Canvas blur is expensive with a crowded room. Shapes and warnings remain visible.
    context.shadowBlur = lowDetail ? 0 : this.hitFlash > 0 ? 18 : 10;
    context.fillStyle = this.hitFlash > 0 ? "#fecdd3" : this.color;
    if (this.type === "hunter") {
      context.rotate(this.facing);
      context.beginPath();
      context.moveTo(this.radius, 0);
      context.lineTo(-this.radius, this.radius * 0.7);
      context.lineTo(-this.radius, -this.radius * 0.7);
      context.closePath();
      context.fill();
      context.rotate(-this.facing);
    } else if (this.type === "brute") {
      context.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const x = Math.cos(angle) * this.radius;
        const y = Math.sin(angle) * this.radius;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.fill();
    } else if (this.type === "spitter" || this.type === "orbit" || this.type === "duelist") {
      context.rotate(this.facing);
      const sides = this.type === "duelist" ? 4 : this.type === "spitter" ? 5 : 8;
      context.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = i * Math.PI * 2 / sides;
        const radius = this.type === "orbit" && i % 2 ? this.radius * 0.55 : this.radius;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.fill();
      context.rotate(-this.facing);
    } else {
      context.beginPath();
      context.arc(0, 0, this.radius, 0, Math.PI * 2);
      context.fill();
    }

    context.shadowBlur = 0;
    const barWidth = this.radius * 2.2;
    context.fillStyle = "#1f2937";
    context.fillRect(-barWidth / 2, -this.radius - 10, barWidth, 4);
    context.fillStyle = "#fb7185";
    context.fillRect(-barWidth / 2, -this.radius - 10, barWidth * (this.health / this.maxHealth), 4);
    context.restore();
  }
}

const BOSS_FORMS = [
  { name: "The Rift Duelist", color: "#fbbf24", health: 800, speed: 60, patterns: ["charge", "slam"] },
  { name: "The Astral Oracle", color: "#38bdf8", health: 1100, speed: 40, patterns: ["volley", "pulse"] },
  { name: "The Soul Warden", color: "#c026d3", health: 1600, speed: 46, patterns: ["slam", "volley", "charge", "pulse"] },
];

class Boss extends Enemy {
  constructor(x, y, formIndex = 2) {
    super(x, y, "brute", 1);
    this.form = BOSS_FORMS[formIndex];
    this.name = this.form.name;
    this.name = this.form.name;
    this.type = "boss";
    this.radius = 34;
    this.speed = this.form.speed;
    this.maxHealth = this.form.health;
    this.health = this.maxHealth;
    this.damage = 16;
    this.attackRange = 70;
    this.score = 2500;
    this.xp = 180;
    this.energy = 70;
    this.color = this.form.color;
    this.phase = 1;
    this.phaseBreak = 0;
    this.patternTimer = 1.4;
    this.currentPattern = "idle";
    this.telegraphDuration = 0.85;
    this.chargeDir = { x: 1, y: 0 };
    this.pulseRadius = 0;
    this.pulseHit = false;
    this.alive = true;
    this.spawnDelay = 1.2;
  }

  takeHit(amount) {
    if (this.phaseBreak > 0 || this.getPhase() > this.phase) return false;
    // Stop a single burst from skipping the next phase.
    const threshold = this.phase === 1 ? 0.66 : this.phase === 2 ? 0.33 : 0;
    if (threshold && this.health > this.maxHealth * threshold) {
      amount = Math.min(amount, this.health - Math.floor(this.maxHealth * threshold));
    }
    return super.takeHit(amount);
  }

  getPhase() {
    const ratio = this.health / this.maxHealth;
    if (ratio <= 0.33) return 3;
    if (ratio <= 0.66) return 2;
    return 1;
  }

  update(deltaTime, player, world) {
    this.hitFlash = Math.max(0, this.hitFlash - deltaTime);
    if (this.spawnDelay > 0) {
      this.spawnDelay -= deltaTime;
      return;
    }
    const nextPhase = this.getPhase();
    if (nextPhase > this.phase) {
      this.phase = nextPhase;
      this.phaseBreak = 0.75;
      this.state = "chase";
      this.currentPattern = "idle";
      this.pulseRadius = 0;
      startScreenShake(6, 0.2);
    }
    if (this.phaseBreak > 0) {
      this.phaseBreak = Math.max(0, this.phaseBreak - deltaTime);
      return;
    }
    this.speed = this.form.speed * (1 + (this.phase - 1) * 0.25);

    if (this.state === "telegraph") {
      this.timer -= deltaTime;
      if (this.currentPattern === "pulse") {
        this.pulseRadius = 28 + (1 - this.timer / this.telegraphDuration) * 210;
      }
      if (this.timer <= 0) {
        this.attack(player, world);
        if (this.state !== "charge") {
          this.state = "recover";
          this.timer = this.phase === 3 ? 0.45 : 0.7;
        }
      }
      return;
    }

    if (this.state === "charge") {
      this.timer -= deltaTime;
      this.x += this.chargeDir.x * 420 * deltaTime;
      this.y += this.chargeDir.y * 420 * deltaTime;
      this.x = Math.min(GAME_WIDTH - this.radius, Math.max(this.radius, this.x));
      this.y = Math.min(GAME_HEIGHT - this.radius, Math.max(this.radius, this.y));
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist < this.radius + player.radius + 4 && player.takeDamage(this.damage + 6, this.name + " charge", this)) {
        startScreenShake(10, 0.2);
        spawnParticles(world.particles, player.x, player.y, 14, "#e879f9");
      }
      if (this.timer <= 0) {
        this.state = "recover";
        this.timer = 0.55;
      }
      return;
    }

    if (this.state === "recover") {
      this.timer -= deltaTime;
      if (this.currentPattern === "pulse") {
        this.pulseRadius += 260 * deltaTime;
        const ring = this.pulseRadius;
        const dist = Math.hypot(player.x - this.x, player.y - this.y);
        if (!this.pulseHit && Math.abs(dist - ring) < 16) {
          this.pulseHit = true;
          if (player.takeDamage(this.damage + 4, this.name + " pulse", this)) {
            startScreenShake(8, 0.18);
            spawnParticles(world.particles, player.x, player.y, 12, "#e879f9");
          }
        }
        if (this.pulseRadius > 320) {
          this.currentPattern = "idle";
          this.pulseRadius = 0;
        }
      }
      if (this.timer <= 0 && this.currentPattern !== "pulse") {
        this.state = "chase";
      }
      if (this.timer <= 0 && this.currentPattern === "pulse" && this.pulseRadius === 0) {
        this.state = "chase";
      }
      return;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.x += (dx / dist) * this.speed * deltaTime;
    this.y += (dy / dist) * this.speed * deltaTime;

    this.patternTimer -= deltaTime;
    if (this.patternTimer <= 0 || dist <= this.attackRange) {
      this.beginPattern(player);
    }
  }

  beginPattern(player) {
    const available = this.form.patterns;
    const unlocked = this.phase === 1 && available.length > 2 ? available.slice(0, 2) : available;
    this.currentPattern = unlocked[Math.floor(encounterRandom() * unlocked.length)];

    this.state = "telegraph";
    this.timer = this.currentPattern === "charge" ? 0.7 : this.telegraphDuration;
    this.patternTimer = this.phase === 3 ? 1.35 : this.phase === 2 ? 1.8 : 2.3;
    this.pulseHit = false;
    this.pulseRadius = 0;

    if (this.currentPattern === "charge") {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      this.chargeDir = { x: dx / dist, y: dy / dist };
    }
  }

  attack(player, world) {
    if (this.currentPattern === "slam") {
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      startScreenShake(12, 0.22);
      spawnParticles(world.particles, this.x, this.y, 18, "#e879f9");
      if (dist <= this.radius + 78 && player.takeDamage(this.damage + 8, this.name + " slam", this)) {
        spawnParticles(world.particles, player.x, player.y, 12, "#fb7185");
      }
      return;
    }

    if (this.currentPattern === "volley") {
      const count = (this.form === BOSS_FORMS[1] ? 4 : 8) + this.phase * 2;
      const speed = this.phase === 3 ? 250 : 200;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + this.aimOffset(player);
        world.projectiles.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 7,
          damage: 12 + this.phase * 2,
          life: 2.4,
          owner: "enemy",
          source: this.name,
          color: "#e879f9",
        });
      }
      return;
    }

    if (this.currentPattern === "charge") {
      this.state = "charge";
      this.timer = 0.32;
      return;
    }

    if (this.currentPattern === "pulse") {
      this.pulseRadius = 24;
      this.pulseHit = false;
      startScreenShake(7, 0.16);
    }
  }

  aimOffset(player) {
    return Math.atan2(player.y - this.y, player.x - this.x) * 0.05;
  }

  draw(context) {
    context.save();
    context.translate(this.x, this.y);
    if (this.spawnDelay > 0) {
      context.globalAlpha = 0.45;
    }

    if (this.phaseBreak > 0) {
      context.strokeStyle = "#ffffff";
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, 0, this.radius + 12 + this.phaseBreak * 18, 0, Math.PI * 2);
      context.stroke();
    }
    if (this.state === "telegraph") {
      const pulse = 1 - this.timer / (this.currentPattern === "charge" ? 0.7 : this.telegraphDuration);
      if (this.currentPattern === "slam") {
        context.strokeStyle = `rgba(244, 114, 182, ${0.3 + pulse * 0.6})`;
        context.lineWidth = 3;
        context.beginPath();
        context.arc(0, 0, this.radius + 78, 0, Math.PI * 2);
        context.stroke();
      } else if (this.currentPattern === "volley") {
        context.strokeStyle = `rgba(232, 121, 249, ${0.25 + pulse * 0.55})`;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(0, 0, this.radius + 18 + pulse * 16, 0, Math.PI * 2);
        context.stroke();
      } else if (this.currentPattern === "charge") {
        context.strokeStyle = `rgba(251, 113, 133, ${0.4 + pulse * 0.5})`;
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(this.chargeDir.x * 280, this.chargeDir.y * 280);
        context.stroke();
      } else if (this.currentPattern === "pulse") {
        context.strokeStyle = `rgba(34, 211, 238, ${0.3 + pulse * 0.55})`;
        context.lineWidth = 3;
        context.beginPath();
        context.arc(0, 0, this.pulseRadius || 40, 0, Math.PI * 2);
        context.stroke();
      }
    }

    if (this.currentPattern === "pulse" && this.pulseRadius > 0 && this.state !== "telegraph") {
      context.strokeStyle = "rgba(34, 211, 238, 0.7)";
      context.lineWidth = 5;
      context.beginPath();
      context.arc(0, 0, this.pulseRadius, 0, Math.PI * 2);
      context.stroke();
    }

    const glow = this.form.color;
    context.shadowColor = glow;
    context.shadowBlur = this.hitFlash > 0 ? 28 : 18;
    context.fillStyle = this.hitFlash > 0 ? "#fae8ff" : glow;
    context.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI / 4) * i - Math.PI / 8;
      const radius = i % 2 === 0 ? this.radius :
        this.radius * (this.form === BOSS_FORMS[0] ? 0.45 : this.form === BOSS_FORMS[1] ? 0.85 : 0.72);
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();

    context.shadowBlur = 0;
    context.fillStyle = "#fdf4ff";
    context.beginPath();
    context.arc(0, 0, 8, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

function spawnWave(waveNumber, canvas) {
  const enemies = [];
  const padding = 36;
  // Encounters have distinct roles, with a shuffled order on each run.
  const formations = {
    1: ["shade", "shade", "shade", "shade"],
    2: ["hunter", "hunter", "shade", "shade", "shade", "shade", "shade"],
    4: ["brute", "duelist", "spitter", "hunter", "shade", "shade", "duelist", "spitter", "shade", "hunter", "shade"],
    6: ["orbit", "orbit", "spitter", "spitter", "brute", "brute", "duelist", "duelist", "hunter", "hunter", "shade", "shade", "shade", "shade", "shade"],
  };
  const types = [...(formations[waveNumber] || formations[1])];
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(encounterRandom() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }

  types.forEach((type, index) => {
    const edge = index % 4;
    let x = GAME_WIDTH / 2;
    let y = GAME_HEIGHT / 2;
    if (edge === 0) {
      x = padding + encounterRandom() * (GAME_WIDTH - padding * 2);
      y = padding;
    } else if (edge === 1) {
      x = GAME_WIDTH - padding;
      y = padding + encounterRandom() * (GAME_HEIGHT - padding * 2);
    } else if (edge === 2) {
      x = padding + encounterRandom() * (GAME_WIDTH - padding * 2);
      y = GAME_HEIGHT - padding;
    } else {
      x = padding;
      y = padding + encounterRandom() * (GAME_HEIGHT - padding * 2);
    }
    const enemy = new Enemy(x, y, type, waveNumber);
    enemy.spawnDelay = 0.7 + index * 0.12;
    enemies.push(enemy);
  });

  return enemies;
}

function separateEnemies(enemies,index=null) {
  for (let i = 0; i < enemies.length; i += 1) {
    const a=enemies[i];if(!a.alive)continue;
    const candidates=index?.queryShot({x:a.x,y:a.y,radius:a.radius+20});
    const count=candidates?candidates.length:enemies.length;
    for(let k=0;k<count;k++){
      const j=candidates?candidates[k]:k;
      if(j<=i)continue;
      const b = enemies[j];
      if (!a.alive || !b.alive) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius + 4;
      if (Math.abs(dx) >= minDist || Math.abs(dy) >= minDist) continue;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared < minDist * minDist) {
        const dist = Math.sqrt(distanceSquared) || 0.001;
        const push = (minDist - dist) / 2;
        const nx = distanceSquared === 0 ? 1 : dx / dist;
        const ny = distanceSquared === 0 ? 0 : dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}
