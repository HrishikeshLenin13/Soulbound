const BLADE_ORDER = ["Dormant Blade", "Awakened Blade", "Ascended Blade", "Eternal Blade"];

const BLADE_STATS = {
  "Dormant Blade": {
    damage: 22,
    range: 58,
    arc: Math.PI * 0.42,
    swingDuration: 0.22,
    attackCooldown: 0.38,
    blastDamage: 28,
    blastCost: 28,
    color: "#94a3b8",
    glow: "rgba(148, 163, 184, 0.45)",
  },
  "Awakened Blade": {
    damage: 34,
    range: 72,
    arc: Math.PI * 0.55,
    swingDuration: 0.2,
    attackCooldown: 0.32,
    blastDamage: 42,
    blastCost: 24,
    color: "#a78bfa",
    glow: "rgba(167, 139, 250, 0.7)",
  },
  "Ascended Blade": {
    damage: 48,
    range: 88,
    arc: Math.PI * 0.7,
    swingDuration: 0.18,
    attackCooldown: 0.26,
    blastDamage: 58,
    blastCost: 20,
    color: "#22d3ee",
    glow: "rgba(34, 211, 238, 0.8)",
  },
  "Eternal Blade": {
    damage: 62, range: 100, arc: Math.PI * 0.78,
    swingDuration: 0.17, attackCooldown: 0.24,
    blastDamage: 75, blastCost: 18, color: "#fef08a",
    glow: "rgba(250, 204, 21, 0.8)",
  },
};

class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 14;
    this.speed = 220;
    this.velocity = { x: 0, y: 0 };
    this.attackChain = 0;
    this.chainTimer = 0;
    this.maxHealth = 100;
    this.health = this.maxHealth;
    this.maxEnergy = 100;
    this.energy = 32;
    this.experience = 0;
    this.xpToNext = 36;
    this.level = 1;
    this.bladeStage = "Dormant Blade";
    this.unlockedBladeIndex = 0;
    this.aimAngle = 0;
    this.invulnTimer = 1.1;
    this.attackTimer = 0;
    this.swing = null;
    this.lastSwing = null;
    this.dashCooldown = 0;
    this.dashBuffer = 0;
    this.blastCooldown = 0;
    this.dashTimer = 0;
    this.slowTimer = 0;
    this.hurtFlash = 0;
    this.dashDir = { x: 1, y: 0 };
    this.lastMove = { x: 1, y: 0 };
    this.upgrades = {};
    this.gear = {};
    this.skillBonuses = {};
    this.damageBySource = {};
    this.element = null;
    this.cosmeticColor = null;
    this.trailStyle = 0;
    this.counterTimer = 0;
    this.counterAngle = null;
    this.wardReady = true;
    this.chargeTime = 0;
    this.transformTimer = 0;
    this.awakening = createAwakeningState();
    this.guardTimer = 0; this.guardCooldown = 0;
    this.lastHurt = 0;
    this.applyBladeStats();
  }

  applyBladeStats() {
    const stats = BLADE_STATS[this.bladeStage];
    const build=resolvePlayerBuild(this,stats);
    this.damage=build.damage;this.swordRange=build.range;this.swordArc=stats.arc;
    this.swingDuration=stats.swingDuration;this.attackCooldown=build.cooldown;
    this.blastDamage=build.blast;this.blastCost=build.cost;
    this.swordColor = stats.color;
    this.swordGlow = stats.glow;
    if (this.cosmeticColor) this.swordColor = this.cosmeticColor;
    if (this.element) {
      this.swordColor = { ember: "#ff9966", frost: "#8ce6ff", storm: "#cf9cff" }[this.element];
    }
    if (activeAwakening(this)) this.swordColor = awakeningColor(this.awakening);
    applyWorldLoadoutStats(this);
  }

  getUnlockedBladeIndex() {
    if (this.level >= 8) return 3;
    if (this.level >= 6) return 2;
    if (this.level >= 3) return 1;
    return 0;
  }

  update(keys, mouse, canvas, deltaSeconds = 0, stick = null) {
    tickAwakening(this, deltaSeconds);
    this.guardTimer = Math.max(0, this.guardTimer - deltaSeconds);
    this.guardCooldown = Math.max(0, this.guardCooldown - deltaSeconds);
    this.transformTimer = Math.max(0, this.transformTimer - deltaSeconds);
    this.counterTimer = Math.max(0, this.counterTimer - deltaSeconds);
    this.lastHurt = Math.max(0, this.lastHurt - deltaSeconds);
    this.slowTimer = Math.max(0, this.slowTimer - deltaSeconds);
    this.invulnTimer = Math.max(0, this.invulnTimer - deltaSeconds);
    this.attackTimer = Math.max(0, this.attackTimer - deltaSeconds);
    this.dashCooldown = Math.max(0, this.dashCooldown - deltaSeconds);
    this.dashBuffer = Math.max(0, this.dashBuffer - deltaSeconds);
    this.blastCooldown = Math.max(0, this.blastCooldown - deltaSeconds);
    this.hurtFlash = Math.max(0, this.hurtFlash - deltaSeconds);
    this.unlockedBladeIndex = this.getUnlockedBladeIndex();
    if (activeAwakening(this) && this.bladeStage !== BLADE_ORDER[this.unlockedBladeIndex]) {
      this.bladeStage = BLADE_ORDER[this.unlockedBladeIndex]; this.applyBladeStats();
    }

    this.lastSwing = null;
    if (this.swing) {
      this.swing.previousProgress = this.swing.progress;
      this.swing.remaining -= deltaSeconds;
      this.swing.progress = 1 - Math.max(0, this.swing.remaining) / this.swing.duration;
      this.swing.phase = combatPhase(this.swing.progress);
      this.lastSwing = this.swing;
      if (this.swing.remaining <= 0) {
        this.swing = null;
      }
    }

    let velocityX = 0;
    let velocityY = 0;
    if (keys.w || keys.arrowup) velocityY -= 1;
    if (keys.s || keys.arrowdown) velocityY += 1;
    if (keys.a || keys.arrowleft) velocityX -= 1;
    if (keys.d || keys.arrowright) velocityX += 1;

    const keyboardMagnitude = Math.hypot(velocityX, velocityY);
    if (!keyboardMagnitude && stick) { velocityX = stick.x; velocityY = stick.y; }
    const magnitude = Math.hypot(velocityX, velocityY);
    const strength = (keyboardMagnitude ? 1 : Math.min(1, magnitude)) * livingFormMovement(this);
    if (magnitude > 0) {
      this.lastMove.x = velocityX / magnitude;
      this.lastMove.y = velocityY / magnitude;
    }

    if (this.dashTimer > 0) {
      const dashStep = Math.min(this.dashTimer, deltaSeconds);
      this.dashTimer -= dashStep;
      this.x += this.dashDir.x * 760 * dashStep;
      this.y += this.dashDir.y * 760 * dashStep;
    } else {
      const targetX = magnitude ? velocityX / magnitude * this.speed * (1 + (this.gear.speed || 0) + (this.skillBonuses.speed || 0) + (this.buildSynergies?.speed || 0)) * strength * (this.slowTimer > 0 ? 0.7 : 1) : 0;
      const targetY = magnitude ? velocityY / magnitude * this.speed * (1 + (this.gear.speed || 0) + (this.skillBonuses.speed || 0) + (this.buildSynergies?.speed || 0)) * strength * (this.slowTimer > 0 ? 0.7 : 1) : 0;
      const blend = 1 - Math.exp(-18 * deltaSeconds);
      this.velocity.x += (targetX - this.velocity.x) * blend;
      this.velocity.y += (targetY - this.velocity.y) * blend;
      this.x += this.velocity.x * deltaSeconds;
      this.y += this.velocity.y * deltaSeconds;
    }
    this.chainTimer = Math.max(0, this.chainTimer - deltaSeconds);

    const padding = this.radius + 4;
    this.x = Math.min(GAME_WIDTH - padding, Math.max(padding, this.x));
    this.y = Math.min(GAME_HEIGHT - padding, Math.max(padding, this.y));
    this.aimAngle = Math.atan2(mouse.y - this.y, mouse.x - this.x);
  }

  draw(context) {
    const blinking = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0;

    if (this.swing) this.drawSwing(context);
    if (this.chargeTime > 0 || this.transformTimer > 0 || this.counterTimer > 0) {
      context.save();
      context.strokeStyle = this.counterTimer > 0 ? "#ffffff" : this.swordColor;
      context.lineWidth = 2;
      context.beginPath();
      const radius = this.radius + 8 + Math.min(1, this.chargeTime / 0.7) * 12 + this.transformTimer * 20;
      context.arc(this.x, this.y, radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }

    context.save();
    context.translate(this.x, this.y);
    context.rotate(this.aimAngle);

    if (this.dashTimer > 0) {
      context.globalAlpha = 0.28;
      context.fillStyle = "#22d3ee";
      context.beginPath();
      context.arc(-18, 0, this.radius + 2, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }

    context.shadowColor = this.hurtFlash > 0 ? "#f87171" : this.swordGlow;
    context.shadowBlur = settings.reducedMotion ? 0 : 14;
    context.fillStyle = this.hurtFlash > 0 ? "#fb7185" : blinking ? "#c4b5fd" : "#8b5cf6";
    context.beginPath();
    context.moveTo(this.radius, 0);
    context.lineTo(-this.radius * 0.65, this.radius * 0.55);
    context.lineTo(-this.radius * 0.65, -this.radius * 0.55);
    context.closePath();
    context.fill();

    // The sprite follows the same swept angle as the hitbox during a strike.
    if(this.swing){
      const s=this.swing,angle=s.angle+(s.direction||1)*s.arc*(s.progress-.5);
      context.rotate(angle-this.aimAngle);
    }
    if (drawWeaponArt(context, this.awakening?.id, this.awakening?.form || 0)) {
      context.restore();
      return;
    }
    const stage = BLADE_ORDER.indexOf(this.bladeStage);
    const tip = 29 + stage * 8;
    const width = 3 + stage;
    context.shadowColor = this.swordColor;
    context.shadowBlur = settings.reducedMotion ? 0 : 8 + stage * 5;
    context.fillStyle = this.swordColor;
    context.beginPath();
    context.moveTo(5, -width);
    context.lineTo(tip - 7, -width);
    context.lineTo(tip, 0);
    context.lineTo(tip - 7, width);
    context.lineTo(5, width);
    context.closePath();
    context.fill();
    context.strokeStyle = "#f8fafc";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(8, 0);
    context.lineTo(tip - 3, 0);
    context.stroke();
    context.strokeStyle = this.swordColor;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(9, -width * 1.8);
    context.lineTo(9, width * 1.8);
    context.stroke();
    if (stage >= 2) {
      context.beginPath();
      context.moveTo(14, -width * 1.6);
      context.lineTo(tip - 10, -width * 1.6);
      context.stroke();
    }

    context.restore();
  }

  drawSwing(context) {
    const swing = this.swing;
    const progress = Math.max(0, Math.min(1, swing.progress));
    const direction = swing.direction || 1;
    const tip = swing.angle + direction * swing.arc * (progress - 0.5);
    const tail = swing.angle + direction * swing.arc * (Math.max(0, progress - 0.28) - 0.5);
    context.save();
    context.translate(this.x, this.y);
    drawLivingSweep(context,this,swing);
    context.save();
    context.rotate(swing.angle);
    if (drawWeaponSlash(context, this.awakening?.id, progress, swing.range)) {
      context.restore(); context.restore(); return;
    }
    context.restore();
    context.strokeStyle = this.swordColor;
    context.shadowColor = this.swordColor;
    context.shadowBlur = settings.reducedMotion ? 0 : 12;
    context.lineWidth = swing.charged ? 10 : swing.finisher ? 7 : 4;
    context.globalAlpha = 0.8 * Math.sin(progress * Math.PI);
    context.beginPath();
    context.arc(0, 0, swing.range, tail, tip, direction < 0);
    context.stroke();
    context.lineWidth = 2;
    context.strokeStyle = "#ffffff";
    if (this.trailStyle === 2) context.setLineDash([3, 6]);
    context.beginPath();
    context.arc(0, 0, swing.range - 4, tail, tip, direction < 0);
    context.stroke();
    if (this.trailStyle === 1) {
      context.beginPath();
      context.arc(0, 0, swing.range - 10, tail, tip, direction < 0);
      context.stroke();
    }
    drawPathTrail(context,this,swing,tip);
    context.restore();
  }

  takeDamage(amount, source = "unknown", origin = null) {
    const before=this.health,result=this.applyIncomingDamage(amount,source,origin);
    if(typeof game!=="undefined"&&game.player===this)recordWarDamage(amount,before,this.health);
    return result;
  }

  applyIncomingDamage(amount, source = "unknown", origin = null) {
    if (this.health <= 0) return false;
    if (tryPerfectParry(this, origin)) return false;
    if (this.awakening.barrier > 0 && this.awakening.barrierTime > 0) {
      this.awakening.barrier = 0; this.awakening.barrierTime = 0;
      recordAwakeningEvent("barrier", this.awakening.id); return false;
    }
    if (this.dashTimer > 0) {
      const window = 0.09 + (this.upgrades.evasion || 0) * 0.02;
      if (this.dashTimer >= 0.14 - window && this.counterTimer <= 0) {
        this.counterTimer = 1;
        this.counterAngle = null;
        if (typeof game !== "undefined") {
          recordFeat(game.profile, "perfect-dodge");
          saveProfile(game.profile);
        }
        if (this.upgrades.tempest) this.gainEnergy(25);
      }
      return false;
    }
    if (this.invulnTimer > 0 || this.health <= 0) return false;
    amount=worldDirectionalBlock(this,origin,amount);
    let damage = amount * Math.pow(0.94, this.upgrades.armor || 0) * (1 - Math.min(.4, (this.gear.armor || 0) + (this.skillBonuses.armor || 0) + (this.buildSynergies?.armor || 0)));
    if (this.wardReady && this.upgrades.ward) {
      damage = Math.max(0, damage - 10 * this.upgrades.ward);
      this.wardReady = false;
    }
    const before = this.health;
    this.health = Math.max(0, this.health - Math.max(1, Math.round(damage)));
    const key = typeof source === "string" ? source : "unknown";
    this.damageBySource[key] = (this.damageBySource[key] || 0) + before - this.health;
    this.invulnTimer = 0.95;
    this.hurtFlash = 0.22;
    this.lastHurt = 0.5;
    if (this.upgrades.thorns && typeof worldState === "function") {
      const world = worldState();
      for (const enemy of world.enemies) {
        if (enemy.alive && Math.hypot(enemy.x - this.x, enemy.y - this.y) < 70 + enemy.radius) {
          resolveHit({ damage: 8 * this.upgrades.thorns, hitIds: new Set() }, enemy, this, world);
        }
      }
    }
    if (typeof playHurtSound === "function") playHurtSound();
    return true;
  }

  gainExperience(amount) {
    this.experience += amount;
    let leveled = false;
    while (this.experience >= this.xpToNext) {
      this.experience -= this.xpToNext;
      this.level += 1;
      if (typeof game !== "undefined" && game.dungeon && game.player === this) game.dungeon.skillPoints++;
      this.xpToNext = Math.round(this.xpToNext * 1.35);
      this.maxHealth += 8;
      this.health = Math.min(this.maxHealth, this.health + 18);
      this.energy = Math.min(this.maxEnergy, this.energy + 16);
      this.unlockedBladeIndex = this.getUnlockedBladeIndex();
      leveled = true;
    }
    return leveled;
  }

  gainEnergy(amount) {
    this.energy = Math.min(this.maxEnergy, this.energy + amount);
  }

  canTransform() {
    return BLADE_ORDER.indexOf(this.bladeStage) < this.unlockedBladeIndex;
  }
}
