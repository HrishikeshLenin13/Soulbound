class Particle {
  constructor(x, y, options = {}) {
    const angle = options.angle ?? Math.random() * Math.PI * 2;
    const speed = options.speed ?? 40 + Math.random() * 140;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.color = options.color || "#a78bfa";
    this.lifetime = options.lifetime ?? 0.28 + Math.random() * 0.35;
    this.maxLifetime = this.lifetime;
    this.size = options.size ?? 2 + Math.random() * 3;
  }

  update(deltaTime) {
    this.x += this.vx * deltaTime;
    this.y += this.vy * deltaTime;
    const drag = Math.exp(-2.45 * deltaTime);
    this.vx *= drag;
    this.vy *= drag;
    this.lifetime -= deltaTime;
  }

  draw(context) {
    const alpha = Math.max(0, this.lifetime / this.maxLifetime);
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = this.color;
    context.shadowColor = this.color;
    context.shadowBlur = 8;
    context.beginPath();
    context.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

class ImpactRing extends Particle {
  constructor(x, y, color, radius) {
    super(x, y, { color, speed: 0, lifetime: 0.38 });
    this.radius = radius;
  }

  draw(context) {
    const progress = 1 - Math.max(0, this.lifetime / this.maxLifetime);
    context.save();
    context.globalAlpha = (1 - progress) * 0.8;
    context.strokeStyle = this.color;
    context.lineWidth = 3 * (1 - progress) + 1;
    context.beginPath();
    context.arc(this.x, this.y, this.radius * (0.5 + progress * 2), 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }
}

function spawnParticles(list, x, y, count = 12, color = "#a78bfa") {
  const available = Math.min(count, Math.max(0, 400 - list.length));
  for (let i = 0; i < available; i += 1) {
    list.push(new Particle(x, y, { color }));
  }
}

const screenShake = {
  intensity: 0,
  duration: 0,
  remaining: 0,
  x: 0,
  y: 0,
};

function startScreenShake(intensity, duration) {
  screenShake.intensity = Math.max(screenShake.intensity, intensity);
  screenShake.duration = duration;
  screenShake.remaining = duration;
}

function updateScreenShake(deltaTime) {
  if (screenShake.remaining <= 0) {
    screenShake.x = 0;
    screenShake.y = 0;
    screenShake.intensity = 0;
    return;
  }

  screenShake.remaining -= deltaTime;
  const fade = Math.max(0, screenShake.remaining / screenShake.duration);
  const power = screenShake.intensity * fade;
  screenShake.x = (Math.random() * 2 - 1) * power;
  screenShake.y = (Math.random() * 2 - 1) * power;
}

function spawnDamageNumber(list, x, y, text, color = "#fde68a") {
  list.push({
    x,
    y,
    text: String(text),
    color,
    life: 0.7,
    maxLife: 0.7,
  });
}

function updateFloaters(list, deltaTime) {
  for (const floater of list) {
    floater.y -= 28 * deltaTime;
    floater.life -= deltaTime;
  }
}

function drawFloaters(context, list) {
  context.save();
  context.font = "bold 13px Trebuchet MS, sans-serif";
  context.textAlign = "center";
  for (const floater of list) {
    if (floater.life <= 0) continue;
    context.globalAlpha = Math.max(0, floater.life / floater.maxLife);
    context.fillStyle = floater.color;
    context.fillText(floater.text, floater.x, floater.y);
  }
  context.restore();
}
