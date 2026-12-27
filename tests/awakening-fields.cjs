const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
for(const id of ["eclipse-fang","stormbreaker"]){
  const {run}=createGame(9);
  assert.equal(run(`(() => {
    resetRun(9);const p=game.player;p.awakening=createAwakeningState("${id}");
    p.level=6;p.energy=100;activateAwakening(p);activateAwakening(p,true);
    const e=new Enemy(480,170,"brute",1);e.spawnDelay=0;e.health=e.maxHealth=10000;
    game.enemies=[e];const s=swordAttack(p,e.x,e.y);s.finisher=true;
    resolveHit(s,e,p,worldState());
    if(p.awakening.fields.length!==1)return false;
    const field=p.awakening.fields[0],point=fieldStrikePoint(field);
    if(!Number.isFinite(point.x)||point.radius<=0)return false;
    for(let i=0;i<4;i++)updateAwakeningBursts(p,.51,worldState());
    if(p.awakening.fields.length)return false;
    createAwakeningField(p,"dominion",100,100);endAwakening(p);
    return p.awakening.fields.length===0 && p.awakening.bursts.length===0;
  })()`),true,id);
}
console.log("Bounded signature fields and cancellation passed.");
