// Boss reactions are bounded and telegraphed. Existing phase machines own attacks.
function bossCombatState(boss) {
  if(!boss.combatBoss){
    let hash=0;for(const c of String(boss.name||"boss"))hash=(hash*31+c.charCodeAt(0))>>>0;
    const paths=AWAKENING_PATHS;
    boss.combatBoss={weak:paths[hash%paths.length].id,resist:paths[(hash+3)%paths.length].id,
      interruptCooldown:0,punish:0,phase:boss.phase||1,
      nodes:[{x:240,y:270,radius:18,health:2,cooldown:0},{x:720,y:270,radius:18,health:2,cooldown:0}]};
  }
  return boss.combatBoss;
}
function tickBossCombat(boss,dt) {
  if(boss.type!=="boss")return;
  const m=bossCombatState(boss);
  m.interruptCooldown=Math.max(0,m.interruptCooldown-dt);m.punish=Math.max(0,m.punish-dt);
  for(const n of m.nodes)if(n.cooldown>0){n.cooldown=Math.max(0,n.cooldown-dt);if(!n.cooldown)n.health=2;}
  if((boss.phase||1)>m.phase){m.phase=boss.phase;m.interruptCooldown=2;}
}
function bossCombatDamage(boss,attack,damage) {
  // Dungeon seals and raid pillars already own their boss counterplay.
  if(boss.type!=="boss"||game.dungeon||game.worldRun?.kind==="raid")return damage;
  const m=bossCombatState(boss);
  if((boss.state==="telegraph"||boss.state==="windup")&&(attack.charged||attack.finisher)&&!m.interruptCooldown){
    boss.state="recover";boss.timer=Math.max(boss.timer||0,.85);
    boss.pulseRadius=0;if(boss.warnings)boss.warnings=[];
    m.interruptCooldown=3.5;m.punish=.8;
  }
  const affinity=attack.path===m.weak?1.12:attack.path===m.resist?.95:1;
  return Math.round(damage*affinity*(m.punish>0?1.15:1));
}
function hitBossResonance(swing,player) {
  if(game.dungeon||game.worldRun?.kind==="raid"||!game.bossActive)return;
  const boss=game.enemies.find(e=>e.alive&&e.type==="boss");if(!boss)return;
  const m=bossCombatState(boss);
  for(const n of m.nodes){
    if(n.cooldown||swing.hitIds.has(n)||!checkSwordHit(swing,n,player))continue;
    swing.hitIds.add(n);
    if(--n.health<=0){n.cooldown=12;m.punish=Math.max(m.punish,1.2);player.gainEnergy(6);
      game.bannerText="Resonance broken · punish";game.bannerTime=1;}
  }
}
function drawBossResonance(ctx) {
  if(game.dungeon||game.worldRun?.kind==="raid"||!game.bossActive)return;
  const boss=game.enemies.find(e=>e.alive&&e.type==="boss");if(!boss)return;
  const m=bossCombatState(boss);
  ctx.save();ctx.strokeStyle="#f0abfc";ctx.fillStyle="#f0abfc";ctx.textAlign="center";ctx.font="12px sans-serif";
  for(const n of m.nodes)if(!n.cooldown){
    ctx.beginPath();ctx.moveTo(n.x,n.y-18);ctx.lineTo(n.x+12,n.y);ctx.lineTo(n.x,n.y+18);ctx.lineTo(n.x-12,n.y);
    ctx.closePath();ctx.stroke();ctx.fillText(String(n.health),n.x,n.y+4);
  }
  const weak=AWAKENING_BY_ID[m.weak].name;
  ctx.fillText(m.punish>0?"Punish window":"Weak · "+weak,480,76);
  ctx.restore();
}
