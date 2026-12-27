const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame(51);
assert.equal(run(`(()=>{
  resetRun(51);const b=createRealmBoss(0,480,170,15);b.spawnDelay=0;b.state="telegraph";b.timer=.5;
  const m=bossCombatState(b),weak=m.weak;
  const damage=bossCombatDamage(b,{charged:true,path:weak},100);
  if(b.state!=="recover"||!m.punish||!m.interruptCooldown||damage!==129)return false;
  b.state="telegraph";bossCombatDamage(b,{finisher:true},100);
  if(b.state!=="telegraph")return false;
  b.phase=2;tickBossCombat(b,4);
  if(m.phase!==2||m.interruptCooldown!==2||m.punish!==0)return false;
  b.phase=1;tickBossCombat(b,1);if(m.phase!==2)return false;
  m.nodes[0].cooldown=12;tickBossCombat(b,12);
  return m.nodes[0].health===2&&m.nodes[0].cooldown===0;
})()`),true);
console.log("Boss interrupt bounds, affinity, phase transition and node recovery passed.");
assert.equal(run(`(()=>{
  const b=createRealmBoss(0,480,170,15);b.state="telegraph";
  game.dungeon={};const dungeon=bossCombatDamage(b,{charged:true},100);game.dungeon=null;
  game.worldRun={kind:"raid"};const raid=bossCombatDamage(b,{charged:true},100);game.worldRun=null;
  return dungeon===100&&raid===100&&b.state==="telegraph"&&!b.combatBoss;
})()`),true);
console.log("Dungeon and raid counterplay remains isolated.");
