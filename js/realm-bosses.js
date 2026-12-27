const REALM_BOSSES = [
  { name: "Briar Sovereign", color: "#8ce39c", health: 820, speed: 42, patterns: ["slam", "roots", "summon", "pulse"], trait: "regrow" },
  { name: "Cinder Regent", color: "#ff985a", health: 980, speed: 44, patterns: ["volley", "charge", "eruption", "fan"], trait: "armor" },
  { name: "Abyss Leviathan", color: "#7edcf7", health: 1080, speed: 46, patterns: ["pulse", "fan", "frost", "volley"], trait: "frost" },
  { name: "Rift Matriarch", color: "#ff6998", health: 1120, speed: 48, patterns: ["charge", "blink", "cross", "slam"], trait: "blink" },
  { name: "Astral Judge", color: "#c8a5ff", health: 1200, speed: 50, patterns: ["cross", "volley", "summon", "pulse"], trait: "orbit" },
  { name: "Celestial Exarch", color: "#ffe2a0", health: 1400, speed: 52, patterns: ["spiral", "roots", "charge", "eruption"], trait: "radiance" },
];

class RealmBoss extends Boss {
  constructor(index, x, y, wave) {
    super(x, y);
    this.form = REALM_BOSSES[index];
    this.name = this.form.name;
    this.color = this.form.color;
    // Preserve time for all three phases even against evolved weapons.
    this.maxHealth = Math.round(this.form.health * 1.25 * (1 + Math.min(0.6, Math.max(0, wave - 15) * 0.025)));
    this.health = this.maxHealth;
    this.patternIndex = 0;
    this.summonsMade = 0;
    this.damage = 10 + index;
    this.speed = 42 + index * 2;
    this.targetX = x;
    this.targetY = y;
    this.rotation = 0;
  }

  update(dt, player, world) {
    const previousPhase = this.phase;
    if (this.form.trait === "orbit" && this.state === "chase" && this.spawnDelay <= 0) {
      const angle = Math.atan2(player.y - this.y, player.x - this.x) + Math.PI / 2;
      this.x = Math.max(this.radius, Math.min(GAME_WIDTH - this.radius, this.x + Math.cos(angle) * 55 * dt));
      this.y = Math.max(this.radius, Math.min(GAME_HEIGHT - this.radius, this.y + Math.sin(angle) * 55 * dt));
    }
    this.rotation += dt * (0.5 + this.phase * 0.3);
    super.update(dt, player, world);
    if (this.phase > previousPhase) {
      if (this.form.trait === "regrow") this.health = Math.min(this.maxHealth, this.health + 25);
      if (this.form.trait === "radiance") {
        for (const shot of world.projectiles) if (shot.owner === "enemy") shot.life = 0;
      }
    }
  }

  takeHit(amount, sourceX, sourceY) {
    if (this.form.trait === "armor" && this.phase === 2) amount *= 0.8;
    return super.takeHit(Math.round(amount), sourceX, sourceY);
  }

  beginPattern(player) {
    const available = this.form.patterns;
    const count = this.phase === 1 ? 2 : this.phase === 2 ? 3 : 4;
    this.currentPattern = available[this.patternIndex++ % count];
    if (typeof playBossCue === "function") playBossCue(this.phase);
    this.state = "telegraph";
    this.timer = this.currentPattern === "charge" ? 0.7 : this.telegraphDuration;
    this.patternTimer = 2.3 - this.phase * 0.3;
    this.pulseRadius = 0;
    this.pulseHit = false;
    this.targetX = player.x;
    this.targetY = player.y;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distance = Math.hypot(dx, dy) || 1;
    this.chargeDir = { x: dx / distance, y: dy / distance };
  }

  attack(player, world) {
    const pattern = this.currentPattern;
    if (["slam", "volley", "charge", "pulse"].includes(pattern)) {
      super.attack(player, world);
      return;
    }
    if (["roots", "eruption", "frost"].includes(pattern)) {
      const count = pattern === "eruption" ? 2 + this.phase : this.phase;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + this.rotation;
        const offset = i === 0 ? 0 : 60;
        world.zones.push({ x: Math.max(30, Math.min(GAME_WIDTH - 30, this.targetX + Math.cos(angle) * offset)),
          y: Math.max(30, Math.min(GAME_HEIGHT - 30, this.targetY + Math.sin(angle) * offset)),
          radius: 30, timer: 0.8, active: false, hit: false, damage: this.damage,
          slow: pattern === "frost", source: this.name, color: this.color });
      }
      return;
    }
    if (pattern === "summon") {
      if (this.summonsMade < 2 && world.enemies.length < 8) {
        this.summonsMade++;
        for (let i = -1; i <= 1; i += 2) {
          const ally = createRealmEnemy("wisp", Math.max(20, Math.min(GAME_WIDTH - 20, this.x + i * 55)), this.y, 5);
          world.enemies.push(ally);
        }
      }
      return;
    }
    if (pattern === "blink") {
      this.x = Math.max(this.radius, Math.min(GAME_WIDTH - this.radius, this.targetX - this.chargeDir.x * 95));
      this.y = Math.max(this.radius, Math.min(GAME_HEIGHT - this.radius, this.targetY - this.chargeDir.y * 95));
      spawnParticles(world.particles, this.x, this.y, 24, this.color);
      this.firePattern(world, "fan");
      return;
    }
    this.firePattern(world, pattern);
  }

  firePattern(world, pattern) {
    const aim = Math.atan2(this.targetY - this.y, this.targetX - this.x);
    const count = pattern === "fan" ? 3 + this.phase * 2 : 8 + this.phase * 2;
    for (let i = 0; i < count; i++) {
      let angle = aim + (i - (count - 1) / 2) * 0.18;
      if (pattern === "cross" || pattern === "spiral") {
        angle = Math.PI * 2 * i / count + (pattern === "spiral" || this.form.trait === "orbit" ? this.rotation : Math.PI / 4);
      }
      world.projectiles.push({ x: this.x, y: this.y, vx: Math.cos(angle) * 225,
        vy: Math.sin(angle) * 225, radius: 6, damage: this.damage, life: 2.8,
        owner: "enemy", source: this.name, color: this.color });
    }
  }

  draw(context) {
    super.draw(context);
    context.save();
    context.translate(this.x, this.y);
    context.strokeStyle = this.color;
    context.lineWidth = 2;
    context.save();
    context.rotate(this.rotation);
    const points = 4 + REALM_BOSSES.indexOf(this.form);
    for (let i = 0; i < points; i++) {
      const angle = Math.PI * 2 * i / points;
      context.beginPath();
      context.arc(0, 0, this.radius + 6, angle, angle + 0.3);
      context.stroke();
    }
    context.restore();
    if (this.state === "telegraph" && !["slam", "volley", "charge", "pulse"].includes(this.currentPattern)) {
      context.beginPath();
      context.arc(this.targetX - this.x, this.targetY - this.y, 34, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  deathEffect(world) {
    const index = REALM_BOSSES.indexOf(this.form);
    const count = 12 + index * 4;
    for (let i = 0; i < count && world.particles.length < 400; i++) {
      const angle = Math.PI * 2 * i / count;
      world.particles.push(new Particle(this.x, this.y, {
        angle, speed: 70 + index * 18, color: this.color, lifetime: 0.55 + index * 0.05
      }));
    }
    for (let i = 0; i < 3 && world.particles.length < 400; i++) {
      world.particles.push(new ImpactRing(this.x, this.y, this.color, 20 + i * (12 + index)));
    }
  }
}

function createRealmBoss(index, x, y, wave) {
  return new RealmBoss(index, x, y, wave);
}


// Short, readable names used by the introduction and the attack warning.
const BOSS_PATTERN_LABELS = {
  slam: "Ground slam", volley: "Aimed volley", charge: "Charge", pulse: "Shockwave",
  roots: "Root fields", eruption: "Eruptions", frost: "Frost fields", summon: "Summons",
  blink: "Blink strike", fan: "Projectile fan", cross: "Crossfire", spiral: "Spiral fire",
};
function bossPreview(boss) {
  if (!boss || !boss.form || !boss.form.patterns) return "";
  if (boss.form.weakness) return "Weakness: " + boss.form.weakness + " · Break arena seals to expose";
  return boss.form.patterns.map(pattern => BOSS_PATTERN_LABELS[pattern] || pattern).join("  ·  ");
}
