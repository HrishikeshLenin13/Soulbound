class Particle {
  constructor(x, y, options = {}) {
    this.reset(x, y, options);
  }

  reset(x, y, options = {}) {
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

const PARTICLE_POOL_LIMIT = 400;
const particlePool = [];
let particleAllocations = 0;

function acquireParticle(x, y, options) {
  if (particlePool.length) {
    const particle = particlePool.pop();
    particle.reset(x, y, options);
    return particle;
  }
  particleAllocations++;
  return new Particle(x, y, options);
}

function releaseParticle(particle) {
  if (particle.constructor === Particle && particlePool.length < PARTICLE_POOL_LIMIT) particlePool.push(particle);
}

function spawnParticles(list, x, y, count = 12, color = "#a78bfa") {
  if(settings.reducedMotion)return;
  const available = Math.min(count, Math.max(0, PARTICLE_POOL_LIMIT - list.length));
  for (let i = 0; i < available; i += 1) {
    list.push(acquireParticle(x, y, { color }));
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
  // Separate overlapping numbers without adding random motion.
  let offset=0;
  for(let i=list.length-1;i>=Math.max(0,list.length-12)&&offset<36;i--){
    const f=list[i];
    if(f.life>0&&Math.abs(f.x-x)<32&&Math.abs(f.y-(y-offset))<13)offset+=13;
  }
  y-=offset;
  list.push({
    x,
    y,
    text: String(text),
    color,
    life: 0.9,
    maxLife: 0.9,
  });
}

function updateFloaters(list, deltaTime) {
  for (const floater of list) {
    if(!settings.reducedMotion)floater.y -= 28 * deltaTime;
    floater.life -= deltaTime;
  }
}

function drawFloaters(context, list) {
  context.save();
  context.font = "bold 13px Trebuchet MS, sans-serif";
  context.textAlign = "center";
  for (const floater of list) {
    if (floater.life <= 0) continue;
    context.globalAlpha = Math.min(1, Math.max(0, floater.life / .22));
    const important=floater.text.startsWith("CRIT")||floater.text==="PARRY";
    context.font=important?"bold 18px Trebuchet MS, sans-serif":"bold 15px Trebuchet MS, sans-serif";
    context.lineWidth=4;context.lineJoin="round";context.strokeStyle="#100e1c";
    context.strokeText(floater.text,floater.x,floater.y);
    context.fillStyle = floater.color;
    context.fillText(floater.text, floater.x, floater.y);
  }
  context.restore();
}

// A single bounded effect per defeated role, drawn without creating child particles.
class RoleDeathEffect extends Particle {
  constructor(x, y, color, role, radius) {
    super(x, y, { color, speed: 0, lifetime: 0.45 });
    this.role = role;
    this.radius = radius;
  }

  draw(context) {
    const progress = 1 - Math.max(0, this.lifetime / this.maxLifetime);
    const radius = this.radius * (0.7 + 2 * progress);
    context.save();
    context.translate(this.x, this.y);
    context.rotate(progress * (this.role === "blink" ? -1 : 1));
    context.globalAlpha = 1 - progress;
    context.strokeStyle = this.color;
    context.lineWidth = 2;
    context.beginPath();
    if (this.role === "shield") {
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
    } else if (this.role === "zone" || this.role === "sniper") {
      const points = this.role === "zone" ? 6 : 4;
      for (let i = 0; i <= points; i++) {
        const a = Math.PI * 2 * i / points;
        const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
        if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
      }
    } else {
      const rays = {heal: 4, summon: 5, fly: 3, blink: 6, elite: 8}[this.role] || 4;
      for (let i = 0; i < rays; i++) {
        const a = Math.PI * 2 * i / rays;
        context.moveTo(Math.cos(a) * radius * 0.5, Math.sin(a) * radius * 0.5);
        context.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      }
    }
    context.stroke();
    context.restore();
  }
}

// One directional impact per sword hit, bounded by the particle budget.
class SwordImpact extends Particle {
  constructor(x,y,angle,color,critical) {
    super(x,y,{color,speed:0,lifetime:critical ? .22 : .15});
    this.angle=angle;this.critical=critical;
  }
  draw(ctx) {
    const t=1-this.lifetime/this.maxLifetime,r=(this.critical?19:12)*(1+t);
    ctx.save();ctx.translate(this.x,this.y);ctx.rotate(this.angle);
    ctx.globalAlpha=Math.max(0,1-t);ctx.strokeStyle=this.color;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-r*.5,-r);ctx.lineTo(r*.4,0);ctx.lineTo(-r*.5,r);
    ctx.moveTo(r*.6,-r*.45);ctx.lineTo(r*1.3,-r*.75);
    ctx.moveTo(r*.6,r*.45);ctx.lineTo(r*1.3,r*.75);ctx.stroke();ctx.restore();
  }
}
function spawnSwordImpact(list,x,y,angle,color,critical) {
  if(settings.reducedMotion||list.length>=PARTICLE_POOL_LIMIT)return;
  list.push(new SwordImpact(x,y,angle,color,critical));
}
