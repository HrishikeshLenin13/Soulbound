const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
function strike(hz){
  const {run}=createGame(60);
  return JSON.parse(JSON.stringify(run(`(()=>{
    resetRun(60);game.runType="training";const p=game.player;
    const e=new Enemy(p.x+30,p.y,"brute",1);e.spawnDelay=0;e.health=e.maxHealth=1000;e.update=()=>{};
    game.enemies=[e];const swing=swordAttack(p,e.x,e.y);
    const phases=new Set();
    for(let i=0;i<${hz};i++){
      updatePlaying(1/${hz});if(p.swing)phases.add(p.swing.phase);
    }
    return {damage:1000-e.health,hits:swing.hitIds.size,phases:[...phases].sort().join(",")};
  })()`)));
}
assert.deepEqual(strike(60),strike(120));
assert.equal(strike(60).hits,1);
assert.ok(strike(60).damage>0);
console.log("60/120 Hz sword phases and single-hit damage agree.");
