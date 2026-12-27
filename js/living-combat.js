// Timing is normalized to each weapon's swing duration.
const COMBAT_TIMING={startup:.18,activeEnd:.78,cancel:.7,buffer:.14};
function combatPhase(progress) {
  if(progress<COMBAT_TIMING.startup)return "startup";
  if(progress<=COMBAT_TIMING.activeEnd)return "active";
  return "recovery";
}
function canCancelCombat(player) {
  return !player.swing||player.swing.progress>=COMBAT_TIMING.cancel;
}
function tickCombatPoise(enemy,dt) {
  if(!Number.isFinite(enemy.poise))return;
  enemy.poiseDelay=Math.max(0,(enemy.poiseDelay||0)-dt);
  if(!enemy.poiseDelay)enemy.poise=Math.min(enemy.maxPoise,enemy.poise+dt*18);
}
function applyCombatImpact(attack,target,player) {
  if(attack.angle===undefined||target.type==="boss"||target.trainingDummy)return;
  const max=target.maxPoise||({brute:45,duelist:22}[target.type]||30);
  target.maxPoise=max;
  target.poise=Math.max(0,(target.poise??max)-(attack.charged?max:attack.finisher?20:10));
  target.poiseDelay=1.2;
  if(target.poise<=0&&!(target.stunImmunity>0)){
    target.stunTimer=attack.charged?.28:.2;target.stunImmunity=2.5;target.poise=max;
  }
  const stage=BLADE_ORDER.indexOf(player.bladeStage);
  const force=attack.finisher?40+stage*8:20;
  const x=Math.max(target.radius,Math.min(GAME_WIDTH-target.radius,target.x+Math.cos(attack.angle)*force));
  const y=Math.max(target.radius,Math.min(GAME_HEIGHT-target.radius,target.y+Math.sin(attack.angle)*force));
  if(game.dungeon)moveDungeonActor(currentDungeonRoom(),target,x,y);
  else {target.x=x;target.y=y;}
}

// Enemies observe visible sword animations only. No input, cooldown or resource reads.
function updateCombatMind(enemy,player,world,dt) {
  if(enemy.type==="boss"||enemy.trainingDummy)return null;
  const m=enemy.combatMind||=( {timer:0,memory:0,memoryTime:0,lastSwing:null,
    intent:"press",guard:0,defenseCooldown:0,retreatCooldown:0,x:enemy.x,y:enemy.y} );
  m.timer-=dt;m.memoryTime=Math.max(0,m.memoryTime-dt);
  m.guard=Math.max(0,m.guard-dt);m.defenseCooldown=Math.max(0,m.defenseCooldown-dt);
  m.retreatCooldown=Math.max(0,m.retreatCooldown-dt);
  if(!m.memoryTime){m.memory=0;m.lastSwing=null;}
  const dx=player.x-enemy.x,dy=player.y-enemy.y,dist=Math.hypot(dx,dy)||1;
  const swing=player.swing;
  if(swing&&swing!==m.lastSwing&&dist<240&&
    (!game.dungeon||dungeonLineClear(currentDungeonRoom(),enemy.x,enemy.y,player.x,player.y))&&
    Math.abs(angleDiff(Math.atan2(dy,dx),enemy.facing))<Math.PI*.75){
    m.lastSwing=swing;m.memory=Math.min(4,m.memory+1);m.memoryTime=2;
  }
  if(m.timer>0||enemy.state!=="chase")return m;
  m.timer=.3;
  const ranged=["spitter","orbit"].includes(enemy.type);
  const low=enemy.health/enemy.maxHealth;
  // Scores use visible distance, own health and remembered animations.
  const scores={press:1,flank:!ranged&&dist>enemy.attackRange*1.3?1.25:0,
    retreat:ranged&&m.retreatCooldown<=0&&dist<enemy.attackRange*.75?(1-low)*2+.8:0,
    brace:dist<90&&m.memory>=3&&m.defenseCooldown<=0?2.4:0};
  let intent="press",best=scores.press;
  for(const key of ["flank","retreat","brace"])if(scores[key]>best){intent=key;best=scores[key];}
  if(intent==="brace"){m.guard=.4;m.defenseCooldown=2.5;m.memory=0;m.memoryTime=0;}
  m.intent=intent;
  const ux=dx/dist,uy=dy/dist;
  if(intent==="retreat"){m.retreatCooldown=2.5;m.x=enemy.x-ux*70;m.y=enemy.y-uy*70;}
  else if(intent==="flank"){
    const side=(world.enemies.indexOf(enemy)%2)?1:-1;
    m.x=player.x-uy*enemy.attackRange*.65*side;
    m.y=player.y+ux*enemy.attackRange*.65*side;
  }else {m.x=player.x;m.y=player.y;}
  return m;
}
function combatGuardDamage(attack,target,player,damage) {
  if(!target.combatMind?.guard||attack.angle===undefined)return damage;
  const incoming=Math.atan2(player.y-target.y,player.x-target.x);
  if(Math.abs(angleDiff(incoming,target.facing))>Math.PI/3)return damage;
  if(attack.charged||attack.finisher){
    target.combatMind.guard=0;
    if(!target.stunImmunity){target.stunTimer=.2;target.stunImmunity=2.5;}
    return damage;
  }
  return Math.round(damage*.65);
}

// Each entry describes three strikes in order: arc, reach and duration multipliers.
const LIVING_CHAINS={
  "eclipse-fang":[[.85,1,.88],[1.1,.95,.92],[1,1.08,.9]],
  "crimson-sovereign":[[.9,1,1.05],[1,.95,1.08],[1.2,1.05,1.12]],
  stormbreaker:[[1,1,.9],[1.18,1,.92],[1.1,1.1,1]],
  "frostbound-oath":[[.95,1,1.05],[1.1,.95,1.08],[1.25,1,1.1]],
  "celestial-verdict":[[.8,1.1,1],[.9,1.08,1],[1,1.15,1.05]],
  "void-requiem":[[1,1,1],[1.2,.95,1.08],[1.3,1.05,1.1]],
};
function applyLivingChain(player,swing,path) {
  const chain=LIVING_CHAINS[path.id]?.[(player.attackChain+2)%3];
  if(!chain)return;
  swing.arc*=chain[0];swing.range*=chain[1];swing.duration*=chain[2];
}
const LIVING_FORM_SPEED={"eclipse-fang":1.12,"crimson-sovereign":.95,stormbreaker:1.1,
  "frostbound-oath":.94,"celestial-verdict":1,"void-requiem":.97};
function livingFormMovement(player) {
  if(!player.awakening?.form)return 1;
  return LIVING_FORM_SPEED[player.awakening.id]||1;
}
function livingFinisher(c) {
  if(!c.swing.finisher||c.swing.identityUsed)return;
  c.swing.identityUsed=true;
  const mastered=game.mastery.claimed[c.path.id]?.includes(4);
  switch(c.path.id){
    case "eclipse-fang":moveAwakeningPlayer(c.p,c.enemy.x-c.p.x,c.enemy.y-c.p.y,mastered?22:16);break;
    case "crimson-sovereign":if(c.swing.counter)c.p.health=Math.min(c.p.maxHealth,c.p.health+(mastered?5:3));break;
    case "stormbreaker":{
      let left=mastered?2:1;
      for(const e of c.world.enemies)if(e!==c.enemy&&e.alive&&Math.hypot(e.x-c.enemy.x,e.y-c.enemy.y)<85){
        resolveHit({damage:8,hitIds:new Set(),awakeningSecondary:true},e,c.p,c.world);
        if(--left<=0)break;
      }break;
    }
    case "frostbound-oath":
      c.enemy.slowTimer=Math.max(c.enemy.slowTimer||0,c.enemy.type==="boss"? .5:1);
      c.enemy.slowFactor=c.enemy.type==="boss"?.15:.3;break;
    case "celestial-verdict":{
      const a=c.swing.angle;
      c.world.projectiles.push({x:c.p.x+Math.cos(a)*22,y:c.p.y+Math.sin(a)*22,
        vx:Math.cos(a)*460,vy:Math.sin(a)*460,radius:4,damage:mastered?14:10,
        life:.5,owner:"player",color:c.path.color,source:"verdict-finisher"});break;
    }
    case "void-requiem":AWAKENING_TECHNIQUES.pull(c);break;
  }
}

// A short, tapered sweep makes the active hit direction readable at a glance.
function drawLivingSweep(ctx,player,swing) {
  if(settings.reducedMotion||swing.progress<COMBAT_TIMING.startup)return;
  const p=Math.min(COMBAT_TIMING.activeEnd,swing.progress),dir=swing.direction||1;
  const end=swing.angle+dir*swing.arc*(p-.5);
  const start=swing.angle+dir*swing.arc*(Math.max(COMBAT_TIMING.startup,p-.24)-.5);
  const fade=swing.progress>COMBAT_TIMING.activeEnd?(1-swing.progress)/(1-COMBAT_TIMING.activeEnd):1;
  if(Math.abs(end-start)<.01)return;
  const r=swing.range;
  ctx.save();ctx.globalAlpha=.26*Math.max(0,fade);ctx.fillStyle=player.swordColor;
  ctx.beginPath();ctx.arc(0,0,r,start,end,dir<0);
  ctx.arc(0,0,Math.max(1,r-7),end,start,dir>=0);ctx.closePath();ctx.fill();ctx.restore();
}
