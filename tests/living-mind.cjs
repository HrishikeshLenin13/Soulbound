const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame(12);
assert.equal(run(`(()=>{
  resetRun(12);const p=game.player,e=new Enemy(p.x-50,p.y,"shade",1);
  e.spawnDelay=0;e.facing=0;game.enemies=[e];
  for(let i=0;i<3;i++){p.swing={angle:0};updateCombatMind(e,p,worldState(),.31);}
  const guarded=e.combatMind.guard>0;
  p.swing=null;updateCombatMind(e,p,worldState(),3);
  return guarded&&e.combatMind.memory===0&&e.combatMind.guard===0;
})()`),true);
assert.equal(run(`(()=>{
  const p=game.player,e=new Enemy(p.x-35,p.y,"spitter",1);e.facing=0;e.health=5;
  game.enemies=[e];const first=updateCombatMind(e,p,worldState(),.31).intent;
  const second=updateCombatMind(e,p,worldState(),.31).intent;
  return first==="retreat"&&second!=="retreat";
})()`),true);
assert.equal(run(`(()=>{
  const p=game.player,e=new Enemy(p.x-100,p.y,"shade",1);e.facing=0;game.enemies=[e];
  let checksum=0;
  for(let i=0;i<5000;i++){
    p.swing=i%7===0?{angle:0}:null;p.energy=i%101;
    const m=updateCombatMind(e,p,worldState(),.3);
    if(!["press","flank","retreat","brace"].includes(m.intent)||!Number.isFinite(m.x))return false;
    checksum+=m.memory;
  }
  return checksum>0;
})()`),true);
console.log("Visible-action memory, retreat cooldown and 5,000 utility decisions passed.");
