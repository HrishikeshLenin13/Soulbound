// Roles share movement and telegraph timing while keeping their attacks distinct.
const VARIANTS = {
  thorn:      { role: "shield", base: "brute", color: "#91ce82" },
  mender:     { role: "heal", base: "spitter", color: "#83e6b6" },
  wisp:       { role: "fly", base: "orbit", color: "#b8f5cc" },
  bulwark:    { role: "shield", base: "brute", color: "#e5a16b" },
  cinder:     { role: "zone", base: "spitter", color: "#ff8550" },
  caller:     { role: "summon", base: "shade", color: "#e9b071" },
  frostguard: { role: "shield", base: "brute", color: "#87d9ef" },
  iceeye:     { role: "sniper", base: "spitter", color: "#a2eaff" },
  shadeblade: { role: "blink", base: "duelist", color: "#fa719d" },
  riftcaller: { role: "summon", base: "shade", color: "#dc78ac" },
  sniper:     { role: "sniper", base: "spitter", color: "#ff8dab" },
  seraph:     { role: "fly", base: "orbit", color: "#c4a9ff" },
  oracle:     { role: "zone", base: "spitter", color: "#d1baff" },
  elite:      { role: "elite", base: "duelist", color: "#f4d397" },
};

class RealmEnemy extends Enemy {
  constructor(type, x, y, wave) {
    const variant = VARIANTS[type];
    super(x, y, variant.base, wave);
    this.variant = type;
    this.role = variant.role;
    this.color = variant.color;
    this.specialTimer = 2;
    this.pattern = 0;
    this.followupPending = false;
    this.followupActive = false;
    if (this.role === "sniper") this.attackRange = 340;
    if (this.role === "heal" || this.role === "summon") this.attackRange = 175;
    if (this.role === "zone") this.attackRange = 210;
  }

  update(dt, player, world) {
    if (!this.alive) { this.followupPending = false; return; }
    if (this.state === "recover" && this.followupPending && this.timer <= this.recoverDuration * 0.5) {
      this.followupPending = false;
      this.followupActive = true;
      this.state = "telegraph";
      this.timer = 0.4;
      this.attackAngle = Math.atan2(player.y - this.y, player.x - this.x);
      this.followupTarget = { x: player.x, y: player.y };
      this.followupTimer = 0;
    }

    if (this.spawnDelay <= 0 && this.state === "chase") {
      this.specialTimer -= dt;
      if (this.role === "blink" && this.specialTimer <= 0) {
        const angle = Math.atan2(player.y - this.y, player.x - this.x);
        const x = player.x - Math.cos(angle) * 85;
        const y = player.y - Math.sin(angle) * 85;
        this.x = Math.max(this.radius, Math.min(world.canvas.width - this.radius, x));
        this.y = Math.max(this.radius, Math.min(world.canvas.height - this.radius, y));
        this.spawnDelay = 0.35;
        this.specialTimer = 3.5;
      }
      if (this.role === "fly") {
        const angle = Math.atan2(player.y - this.y, player.x - this.x);
        this.x += Math.cos(angle + Math.PI / 2) * 65 * dt;
        this.y += Math.sin(angle + Math.PI / 2) * 65 * dt;
      }
    }
    const wasTelegraph = this.state === "telegraph";
    super.update(dt, player, world);
    if (wasTelegraph && this.state === "recover") {
      if (this.followupActive) this.followupActive = false;
      else if (this.wave >= 3 && ["shield", "sniper", "zone"].includes(this.role)) {
        this.followupPending = true;
        this.followupTimer = 0;
      }
    }
  }

  takeHit(amount, sourceX, sourceY, attack) {
    if (this.role === "shield" && Number.isFinite(sourceX)) {
      const incoming = Math.atan2(sourceY - this.y, sourceX - this.x);
      if (Math.abs(angleDiff(incoming, this.facing)) < Math.PI / 3 && !this.guardBrokenTimer) {
        if ((attack?.charged || attack?.finisher) && !this.guardBreakImmunity) {
          this.guardBrokenTimer=1.3; this.guardBreakImmunity=3.5;
        } else amount *= 0.35;
      }
    }
    return super.takeHit(Math.round(amount));
  }

  attack(player, world) {
    this.pattern++;
    if (this.followupActive) {
      if (this.role === "sniper") { this.fireVolley(world, 2, this.attackAngle); return; }
      if (this.role === "zone") {
        world.zones.push({ ...this.followupTarget, radius: 30, timer: 0.7,
          active: false, hit: false, damage: this.damage, color: this.color });
        return;
      }
      super.attack(player, world);
      return;
    }
    if (this.role === "heal") {
      const ally = world.enemies.find(enemy => enemy !== this && enemy.alive &&
        enemy.health < enemy.maxHealth && Math.hypot(enemy.x - this.x, enemy.y - this.y) < 170);
      if (ally) {
        ally.health = Math.min(ally.maxHealth, ally.health + 18 + this.wave * 2);
        spawnDamageNumber(world.floaters, ally.x, ally.y - ally.radius, "HEAL", "#86efac");
      }
      return;
    }
    if (this.role === "summon") {
      if (world.enemies.filter(enemy => enemy.alive).length < 28) {
        const summon = new Enemy(this.x + 24, this.y, "hunter", this.wave);
        summon.spawnDelay = 1;
        world.enemies.push(summon);
      }
      return;
    }
    if (this.role === "zone" || (this.role === "elite" && this.pattern % 3 === 0)) {
      world.zones.push({ x: player.x, y: player.y, radius: 38, timer: 1.2,
        active: false, hit: false, damage: this.damage, color: this.color });
      return;
    }
    if (this.role === "sniper") {
      world.projectiles.push({ x: this.x, y: this.y, vx: Math.cos(this.attackAngle) * 440,
        vy: Math.sin(this.attackAngle) * 440, radius: 5, damage: this.damage + 3,
        life: 2.5, owner: "enemy", source: this.variant, color: this.color });
      return;
    }
    if (this.role === "fly") { this.fireVolley(world, 2, this.attackAngle); return; }
    if (this.role === "elite" && this.pattern % 3 === 1) {
      this.fireVolley(world, 3, this.attackAngle);
      return;
    }
    super.attack(player, world);
  }

  draw(context) {
    super.draw(context);
    if (this.followupActive && this.state === "telegraph" && this.role === "zone") {
      context.save();
      context.strokeStyle = "#fb7185";
      context.beginPath();
      context.arc(this.followupTarget.x, this.followupTarget.y, 30, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
    if (this.role !== "shield") return;
    context.save();
    context.translate(this.x, this.y);
    context.rotate(this.facing);
    context.strokeStyle = "#e2e8f0";
    context.lineWidth = 4;
    context.beginPath();
    context.arc(0, 0, this.radius + 4, -Math.PI / 3, Math.PI / 3);
    context.stroke();
    context.restore();
  }
}

function createRealmEnemy(type, x, y, wave) {
  // Endless keeps cycling, but individual enemies have a finite scaling ceiling.
  return new RealmEnemy(type, x, y, Math.min(45, Math.max(1, wave)));
}

function updateZones(zones, dt, player) {
  for (const zone of zones) {
    zone.timer -= dt;
    if (zone.timer <= 0 && !zone.active) {
      zone.active = true;
      zone.timer = 0.7;
    }
    if (zone.active && !zone.hit && Math.hypot(player.x - zone.x, player.y - zone.y) < zone.radius + player.radius) {
      zone.hit = true;
      if (player.takeDamage(zone.damage, zone.source || "area denial") && zone.slow) player.slowTimer = 1;
    }
  }
  let next = 0;
  for (const zone of zones) if (zone.timer > 0) zones[next++] = zone;
  zones.length = next;
}

function drawZones(context, zones) {
  context.save();
  for (const zone of zones) {
    context.fillStyle = zone.color;
    context.strokeStyle = zone.color;
    context.globalAlpha = zone.active ? 0.4 : 0.12;
    context.beginPath();
    context.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 0.9;
    strokeWarningPath(context, "#fff1f2");
  }
  context.restore();
}
