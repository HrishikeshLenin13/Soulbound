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
