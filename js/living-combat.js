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
