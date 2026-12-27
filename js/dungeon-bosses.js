// Dungeon bosses use fixed attack sequences and two one-use arena seals.
const DUNGEON_BOSSES = [
  {name: "Bellkeeper Vey", color: "#fbbf24", health: 620, speed: 43, weakness: "storm", reward: "sun-oath",
    patterns: ["bell", "charge", "cross", "pulse"]},
  {name: "Mire Empress Oru", color: "#86efac", health: 690, speed: 40, weakness: "ember", reward: "dawn-vestment",
    patterns: ["bloom", "volley", "roots", "slam"]},
  {name: "Glass Revenant Kael", color: "#7dd3fc", health: 650, speed: 57, weakness: "frost", reward: "eclipse-mail",
    patterns: ["lances", "charge", "shards", "cross"]},
  {name: "Hollow Regent Syth", color: "#d8b4fe", health: 740, speed: 46, weakness: "charged", reward: "halo-relic",
    patterns: ["spiral", "grid", "fan", "pulse"]},
];
const BOSS_SEALS = [{x: 300, y: 285}, {x: 690, y: 285}];

class DungeonBoss extends Boss {
  constructor(index, x, y) {
    super(x, y);
    this.form = DUNGEON_BOSSES[index];
    this.name = this.form.name; this.color = this.form.color;
    this.maxHealth = this.form.health; this.health = this.maxHealth;
    this.damage = 12; this.patternIndex = 0; this.seals = [false, false];
    this.exposed = 0; this.warnings = []; this.targetX = x; this.targetY = y;
    this.speed = this.form.speed;
  }

  update(dt, player, world) {
    this.exposed = Math.max(0, this.exposed - dt);
    super.update(dt, player, world);
  }

  takeHit(amount, sourceX, sourceY, attack) {
    const element = typeof game !== "undefined" ? game.player.element : null;
    const multiplier = (this.exposed > 0 ? 1.35 : 1) * (element === this.form.weakness || this.form.weakness === "charged" && attack?.charged ? 1.15 : 1);
    return super.takeHit(Math.round(amount * multiplier));
  }

  beginPattern(player) {
    const count = this.phase + 1;
    this.currentPattern = this.form.patterns[this.patternIndex++ % count];
    this.state = "telegraph"; this.timer = this.currentPattern === "charge" ? .7 : .9;
    this.patternTimer = 2.1 - this.phase * .25;
    this.pulseRadius = 0; this.pulseHit = false;
    this.targetX = player.x; this.targetY = player.y;
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    this.chargeDir = {x: Math.cos(angle), y: Math.sin(angle)};
    this.warnings = [];
    if (["bell", "bloom", "roots", "lances", "grid"].includes(this.currentPattern)) {
      const count = this.phase + 2;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 48;
        const x = this.currentPattern === "grid" ? 300 + i * 85 :
          this.targetX + (this.currentPattern === "lances" ? offset : Math.cos(i * 2.4) * 55);
        const y = this.currentPattern === "lances" ? this.targetY :
          this.currentPattern === "grid" ? 180 + (i % 2) * 170 : this.targetY + Math.sin(i * 2.4) * 55;
        this.warnings.push({x: Math.max(30, Math.min(930, x)), y: Math.max(30, Math.min(510, y)), radius: 25 + this.phase * 3});
      }
    }
    playBossCue(this.phase);
  }

  attack(player, world) {
    const pattern = this.currentPattern;
    if (["charge", "pulse", "slam", "volley"].includes(pattern)) { super.attack(player, world); return; }
    if (this.warnings.length) {
      for (const w of this.warnings) world.zones.push({...w, timer: .45, active: false, hit: false,
        damage: this.damage + this.phase * 2, color: this.color, source: this.name});
      this.warnings = [];
      return;
    }
    const count = (pattern === "fan" ? 4 : 6) + this.phase * 2;
    const aim = Math.atan2(this.targetY - this.y, this.targetX - this.x);
    for (let i = 0; i < count; i++) {
      const angle = pattern === "fan" || pattern === "shards" ? aim + (i - (count - 1) / 2) * .17 :
        Math.PI * 2 * i / count + (pattern === "spiral" ? this.patternIndex * .37 : Math.PI / 4);
      world.projectiles.push({x: this.x, y: this.y, vx: Math.cos(angle) * 220, vy: Math.sin(angle) * 220,
        radius: 5, damage: this.damage, life: 2.8, owner: "enemy", source: this.name, color: this.color});
    }
  }

  draw(context) {
    super.draw(context);
    context.save();
    if (this.state === "telegraph") {
      for (const w of this.warnings) {
        context.beginPath(); context.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        strokeWarningPath(context, this.color);
      }
    }
    if (this.exposed > 0) {
      context.strokeStyle = "#ffffff"; context.lineWidth = 3; context.beginPath();
      context.arc(this.x, this.y, this.radius + 9, 0, Math.PI * 2); context.stroke();
    }
    context.restore();
  }

  deathEffect(world) {
    for (let i = 0; i < 3 && world.particles.length < 400; i++) {
      world.particles.push(new ImpactRing(this.x, this.y, this.color, 20 + i * 16));
    }
  }
}

function useBossSeal() {
  const boss = game.enemies.find(e => e instanceof DungeonBoss && e.alive);
  if (!boss) return false;
  const index = BOSS_SEALS.findIndex((point, i) => !boss.seals[i] && nearDungeonPoint(point));
  if (index < 0) return false;
  boss.seals[index] = true; boss.exposed = 5;
  game.bannerText = "Seal broken · Boss exposed"; game.bannerTime = 1.4;
  return true;
}

function drawBossSeals(context) {
  const boss = game.enemies.find(e => e instanceof DungeonBoss && e.alive);
  if (!boss) return;
  context.save();
  BOSS_SEALS.forEach((p, i) => {
    context.strokeStyle = boss.seals[i] ? "#475569" : "#fef08a"; context.lineWidth = 3;
    context.strokeRect(p.x - 12, p.y - 12, 24, 24);
  });
  context.restore();
}
