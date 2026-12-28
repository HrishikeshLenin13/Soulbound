// Techniques trigger only on a confirmed sword hit. Secondary hits never trigger techniques.
function moveAwakeningPlayer(player, dx, dy, distance) {
  const length = Math.hypot(dx, dy) || 1;
  const x = Math.max(player.radius + 4, Math.min(GAME_WIDTH - player.radius - 4, player.x + dx / length * distance));
  const y = Math.max(player.radius + 4, Math.min(GAME_HEIGHT - player.radius - 4, player.y + dy / length * distance));
  if (game.dungeon) moveDungeonActor(currentDungeonRoom(), player, x, y);
  else { player.x = x; player.y = y; }
}
function awakeningArea(world, player, x, y, radius, damage, limit = 8) {
  let count = 0;
  for (const enemy of world.enemies) {
    if (!enemy.alive || Math.hypot(enemy.x - x, enemy.y - y) > radius + enemy.radius) continue;
    if (game.dungeon && !dungeonLineClear(currentDungeonRoom(), x, y, enemy.x, enemy.y)) continue;
    resolveHit({damage, hitIds:new Set(), awakeningSecondary:true}, enemy, player, world);
    if (++count >= limit) break;
  }
  return count;
}
function awakeningQueue(player, x, y, radius, damage, delay) {
  const queue = player.awakening.bursts;
  if (queue.length < 8) queue.push({x, y, radius, damage, delay});
}
function createAwakeningField(player, type, x, y) {
  const fields=player.awakening.fields;
  if(fields.length>=2)return;
  fields.push({type,x,y,radius:type==="dominion"?95:110,pulse:0,
    timer:.3,damage:Math.round(player.damage*.55)});
}
function fieldStrikePoint(field) {
  if(field.type==="dominion")return {x:field.x,y:field.y,radius:field.radius};
  const angle=field.pulse*Math.PI*2/4+.4;
  return {x:field.x+Math.cos(angle)*55,y:field.y+Math.sin(angle)*55,radius:38};
}
function updateAwakeningBursts(player, dt, world) {
  const queue = player.awakening?.bursts;
  if (!queue) return;
  const fields=player.awakening.fields;
  for(let i=fields.length-1;i>=0;i--){
    const field=fields[i];field.timer-=dt;
    if(field.timer>0)continue;
    const strike=fieldStrikePoint(field);
    awakeningArea(world,player,strike.x,strike.y,strike.radius,field.damage,8);
    if(world.particles.length<400)world.particles.push(new ImpactRing(strike.x,strike.y,player.swordColor,strike.radius/2));
    field.pulse++;field.timer=.5;
    if(field.pulse>=4)fields.splice(i,1);
  }
  for (let i = queue.length - 1; i >= 0; i--) {
    const burst = queue[i]; burst.delay -= dt;
    if (burst.delay > 0) continue;
    awakeningArea(world, player, burst.x, burst.y, burst.radius, burst.damage);
    if (world.particles.length < 400) world.particles.push(new ImpactRing(burst.x, burst.y, player.swordColor, burst.radius / 2));
    queue.splice(i, 1);
  }
}
const AWAKENING_TECHNIQUES = {
  shadow: c => { if (c.swing.finisher && c.ready) { moveAwakeningPlayer(c.p, c.enemy.x-c.p.x, c.enemy.y-c.p.y, 28); c.used(); } },
  reversal: c => { if (c.swing.counter && c.ready) { c.p.health = Math.min(c.p.maxHealth, c.p.health + 5); recordAwakeningEvent("reversal",c.path.id); c.used(); } },
  lightning: c => {
    if (!c.ready) return;
    const next = c.world.enemies.find(e => e !== c.enemy && e.alive && Math.hypot(e.x-c.enemy.x,e.y-c.enemy.y)<100 &&
      (!game.dungeon || dungeonLineClear(currentDungeonRoom(),c.enemy.x,c.enemy.y,e.x,e.y)));
    if (next) { resolveHit({damage:12,hitIds:new Set(),awakeningSecondary:true}, next,c.p,c.world); recordAwakeningEvent("chain",c.path.id); c.used(); }
  },
  frost: c => { c.enemy.slowTimer = Math.max(c.enemy.slowTimer || 0, 1.2); c.enemy.slowFactor = Math.max(c.enemy.slowFactor || 0, .25); },
  radiant: c => {
    if (!c.ready || !c.swing.timing || c.swing.timing !== "quick") return;
    const a=c.swing.angle;
    c.world.projectiles.push({x:c.p.x+Math.cos(a)*22,y:c.p.y+Math.sin(a)*22,vx:Math.cos(a)*420,vy:Math.sin(a)*420,
      radius:5,damage:Math.round(c.p.damage*.35),life:.55,owner:"player",color:c.path.color,source:"radiant"});
    c.used();
  },
  rift: c => { if (c.swing.finisher && c.ready) { awakeningArea(c.world,c.p,c.enemy.x,c.enemy.y,48,Math.round(c.p.damage*.4),3); c.used(); } },
  blink: c => { moveAwakeningPlayer(c.p,c.enemy.x-c.p.x,c.enemy.y-c.p.y,36); },
  siphon: c => { if (c.swing.counter) c.p.health=Math.min(c.p.maxHealth,c.p.health+8); },
  rush: c => { moveAwakeningPlayer(c.p,Math.cos(c.swing.angle),Math.sin(c.swing.angle),48); },
  barrier: c => {
    c.p.awakening.barrier=1; c.p.awakening.barrierTime=2;
    const angle=c.swing.angle, x=c.p.x+Math.cos(angle)*45, y=c.p.y+Math.sin(angle)*45;
    if(c.p.awakening.walls.length<2 && (!game.dungeon || !dungeonCircleBlocked(currentDungeonRoom(),x,y,8)))
      c.p.awakening.walls.push({x,y,angle,time:2,charges:3});
  },
  lance: c => { awakeningArea(c.world,c.p,c.enemy.x,c.enemy.y,35,Math.round(c.p.damage*.5),2); },
  pull: c => {
    for (const e of c.world.enemies) {
      if (!e.alive || e.type==="boss" || Math.hypot(e.x-c.enemy.x,e.y-c.enemy.y)>90) continue;
      const x=e.x+(c.enemy.x-e.x)*.35, y=e.y+(c.enemy.y-e.y)*.35;
      if (game.dungeon) moveDungeonActor(currentDungeonRoom(),e,x,y); else {e.x=x;e.y=y;}
      if (e !== c.enemy) recordAwakeningEvent("pull",c.path.id);
    }
  },
  dominion: c => createAwakeningField(c.p,"dominion",c.enemy.x,c.enemy.y),
  cataclysm: c => { for(let i=1;i<=3;i++) awakeningQueue(c.p,c.p.x,c.p.y,45+i*12,Math.round(c.p.damage*.65),i*.2); },
  tempest: c => createAwakeningField(c.p,"tempest",c.enemy.x,c.enemy.y),
  stillness: c => {
    for(const e of c.world.enemies) if(e.alive && Math.hypot(e.x-c.p.x,e.y-c.p.y)<140) {
      e.slowTimer=Math.max(e.slowTimer||0,e.type==="boss"?1:2); e.slowFactor=e.type==="boss"?.2:.65;
    }
    c.p.awakening.barrier=1; c.p.awakening.barrierTime=2;
  },
  judgment: c => { for(let i=1;i<=3;i++) awakeningQueue(c.p,c.enemy.x,c.enemy.y,32,Math.round(c.p.damage*.8),i*.24); },
  horizon: c => {
    AWAKENING_TECHNIQUES.pull(c);
    awakeningQueue(c.p,c.enemy.x,c.enemy.y,85,Math.round(c.p.damage*1.5),.75);
  },
};
// Passives have their own cooldown, independent of charged and form techniques.
const AWAKENING_PASSIVE_COOLDOWNS = {slow:6};
const AWAKENING_PASSIVES = {
  critical: c => { if(!c.swing.critical)return false; c.p.gainEnergy(2); return true; },
  counter: c => { if(!c.swing.counter)return false; c.p.health=Math.min(c.p.maxHealth,c.p.health+2); return true; },
  chain: c => { if(!c.swing.dashAttack&&!c.swing.airStep)return false; c.p.gainEnergy(2); return true; },
  slow: c => {
    if(!c.swing.finisher||!(c.enemy.slowTimer>0))return false;
    c.p.awakening.barrier=1;c.p.awakening.barrierTime=1.5;return true;
  },
  precision: c => { if(c.swing.timing!=="quick")return false; c.p.gainEnergy(2); return true; },
  risk: c => { if(c.p.health>=c.p.maxHealth*.5)return false; c.p.gainEnergy(1); return true; },
};
function worldBranchFinisher(c) {
  const a=c.p.awakening,branch=c.p.loadout?.branch;
  if(!c.swing.form||!c.swing.finisher||a.branchProc>0||!["tempo","force"].includes(branch))return false;
  a.branchProc=3.5;
  if(branch==="tempo"){
    AWAKENING_TECHNIQUES[c.path.charge](c);c.p.gainEnergy(3);
  }else{
    const radius={shadow:32,reversal:48,lightning:52,frost:40,radiant:60,rift:68}[c.path.primary]||40;
    awakeningQueue(c.p,c.enemy.x,c.enemy.y,radius,Math.round(c.p.damage*.4),.28);
    if(c.path.primary==="frost")AWAKENING_TECHNIQUES.frost(c);
  }
  return true;
}
function awakeningOnHit(player, enemy, swing, world) {
  const path = activeAwakening(player), a = player.awakening;
  if (!path || !swing.path || swing.awakeningTriggered) return;
  swing.awakeningTriggered = true; // At most one technique per swing, even on a cleave.
  const c = {p:player, enemy, swing, world, path, ready:a.lastHitTime<=0, used:()=>{a.lastHitTime=.6;}};
  livingFinisher(c);
  worldBranchFinisher(c);
  if(a.passiveCooldown<=0 && AWAKENING_PASSIVES[path.passive](c)) a.passiveCooldown=AWAKENING_PASSIVE_COOLDOWNS[path.passive]||2;
  if (swing.form === 1 && swing.finisher && a.formProc <= 0) {
    AWAKENING_TECHNIQUES[path.primary](c); a.formProc = 1.5;
  }
  if(swing.form && swing.finisher && a.masteryProc<=0 && game.mastery.claimed[path.id]?.includes(4)){
    // The fifth milestone unlocks a distinct, rate-limited mastery technique.
    const mastered={
      "eclipse-fang":()=>awakeningQueue(player,enemy.x,enemy.y,28,Math.round(player.damage*.45),.2),
      "crimson-sovereign":()=>{player.health=Math.min(player.maxHealth,player.health+4);},
      stormbreaker:()=>awakeningArea(world,player,enemy.x,enemy.y,65,10,3),
      "frostbound-oath":()=>{a.barrier=1;a.barrierTime=1.5;},
      "celestial-verdict":()=>awakeningQueue(player,enemy.x,enemy.y,38,Math.round(player.damage*.5),.3),
      "void-requiem":()=>AWAKENING_TECHNIQUES.pull(c),
    };
    mastered[path.id](); a.masteryProc=4;
  }
  if (swing.charged) AWAKENING_TECHNIQUES[path.charge](c);
  else AWAKENING_TECHNIQUES[path.primary](c);
  if (swing.form===2 && swing.finisher && !a.signatureUsed) {
    a.signatureUsed=true; AWAKENING_TECHNIQUES[path.signature](c);
    a.recovery=AWAKENING_RULES.recovery;
    recordAwakeningEvent("signature", path.id);
  }
  recordAwakeningEvent("hit", path.id);
  if (swing.charged) recordAwakeningEvent("charged",path.id);
  if (swing.counter) recordAwakeningEvent("counter",path.id);
  if (swing.critical) recordAwakeningEvent("critical",path.id);
  if (swing.finisher) recordAwakeningEvent("finisher",path.id);
  if (swing.airStep || (swing.charged && swing.dashAttack)) recordAwakeningEvent("mobility",path.id);
  if (player.health < player.maxHealth*.5) recordAwakeningEvent("risk",path.id);
}
function startGuard(player) {
  if (player.guardCooldown>0 || player.health<=0 || player.awakening?.recovery>0 || !cancelAwakeningAttack(player)) return false;
  player.guardTimer=.18; player.guardCooldown=1.1; return true;
}
function tryPerfectParry(player, origin) {
  if (player.guardTimer<=0 || !origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.y)) return false;
  const angle=Number.isFinite(origin.vx)&&Number.isFinite(origin.vy) ?
    Math.atan2(-origin.vy,-origin.vx) : Math.atan2(origin.y-player.y,origin.x-player.x);
  if(Math.abs(angleDiff(angle,player.aimAngle))>Math.PI*.46) return false;
  if(game.runType==="training" && game.training) {
    game.training.lastParryMs=Math.round((.18-player.guardTimer)*1000);
    game.training.feedbackTime=1.5;
  }
  player.guardTimer=0; player.counterTimer=.85; player.counterAngle=angle;
  if(typeof worldState==="function"){
    const world=worldState();
    spawnDamageNumber(world.floaters,player.x,player.y-24,"PARRY","#67e8f9");
    if(!settings.reducedMotion)spawnParticles(world.particles,player.x,player.y,10,"#67e8f9");
  }
  recordAwakeningEvent("parry",player.awakening?.id);
  return true;
}
function airStepAttack(player, x, y) {
  if(!activeAwakening(player)||player.energy<18||player.awakening.stepCooldown>0||
    player.attackTimer>0||player.swing||player.awakening.recovery>0)return false;
  const angle=Math.atan2(y-player.y,x-player.x);
  moveAwakeningPlayer(player,Math.cos(angle),Math.sin(angle),55);
  const swing=swordAttack(player,player.x+Math.cos(angle)*100,player.y+Math.sin(angle)*100);
  if(!swing)return false;
  player.energy-=18;recordLabSpend(18);player.awakening.stepCooldown=3.5;
  swing.airStep=true;swing.damage=Math.round(swing.damage*.85);
  return true;
}

function blockAwakeningProjectiles(player, shots) {
  const walls=player.awakening.walls;
  if(!walls.length)return;
  for(const shot of shots) {
    if(shot.owner!=="enemy"||shot.life<=0)continue;
    for(const wall of walls){
      if(wall.charges<=0)continue;
      const dx=-Math.sin(wall.angle)*28,dy=Math.cos(wall.angle)*28;
      const x=shot.previousX??shot.x,y=shot.previousY??shot.y;
      // Test the swept shot against small overlapping circles along the barrier.
      for(let i=-2;i<=2;i++){
        if(segmentHitsCircle(x,y,shot.x,shot.y,wall.x+dx*i/2,wall.y+dy*i/2,shot.radius+8)){
          shot.life=0;wall.charges--;break;
        }
      }
      if(shot.life<=0)break;
    }
  }
}
function drawAwakeningTelegraphs(ctx, player) {
  const a=player.awakening, path=activeAwakening(player);
  if(!path)return;
  ctx.save();ctx.strokeStyle=path.color;ctx.lineWidth=2;
  for(const w of a.walls){
    if(!w.charges)continue;
    const dx=-Math.sin(w.angle)*28,dy=Math.cos(w.angle)*28;
    ctx.beginPath();ctx.moveTo(w.x-dx,w.y-dy);ctx.lineTo(w.x+dx,w.y+dy);ctx.stroke();
  }
  ctx.setLineDash([4,5]);
  for(const field of a.fields){
    ctx.beginPath();ctx.arc(field.x,field.y,field.radius,0,Math.PI*2);ctx.stroke();
    const strike=fieldStrikePoint(field);
    ctx.beginPath();ctx.arc(strike.x,strike.y,strike.radius,0,Math.PI*2);ctx.stroke();
  }
  for(const b of a.bursts){
    ctx.beginPath();ctx.arc(b.x,b.y,b.radius,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
}

function cancelAwakeningAttack(player, emergencyDash=false) {
  // Dash may interrupt startup, before the blade can deal damage.
  if (!canCancelCombat(player) && !(emergencyDash && !player.swing.airStep && player.swing.progress < COMBAT_TIMING.startup)) return false;
  if (!player.swing) return true;
  player.swing = null; player.lastSwing = null;
  return true;
}
