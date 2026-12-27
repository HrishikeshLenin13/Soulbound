const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run,key}=createGame(3);
key("8");assert.equal(run("game.mode"),"raid-setup");key("m");key("Enter");
assert.equal(run("game.worldRun.modifier"),true);
assert.equal(run("game.enemies[0] instanceof RaidBoss"),true);
for(let i=0;i<8;i++){
  assert.equal(run(`new Set(raidShapes(${i},{x:400,y:200},{x:480,y:270}).map(s=>s.r||s.width)).size>0`),true);
  assert.equal(run(`(()=>{const b=new RaidBoss(${i},400,200,1);b.spawnDelay=0;b.phaseBreak=0;
    b.takeHit(b.maxHealth,0,0,{});if(b.phase!==2)return false;
    b.phaseBreak=0;b.takeHit(b.maxHealth,0,0,{});return b.phase===3;})()`),true);
}
assert.equal(run(`(()=>{const p=game.worldRun.pillars[0];game.player.x=p.x;game.player.y=p.y;
  const swing={angle:0,arc:2,range:80,previousProgress:.2,progress:.6,hitIds:new Set()};
  hitRaidPillars(swing,game.player);hitRaidPillars(swing,game.player);return p.health;})()`),1);
run('finishWorldRun(true)');assert.equal(run("game.worldProgress.raids[0]"),2);
run('startWorldRaid(1,2,false,true);finishWorldRun(true)');
assert.equal(run("game.worldProgress.raidPractice[1]"),3);
assert.equal(run("game.worldProgress.raids[1]"),undefined);
console.log("Eight raid phases, pillar hit deduplication and records passed.");
