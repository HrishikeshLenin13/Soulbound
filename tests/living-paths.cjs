const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame(32);
assert.equal(run(`(()=>{
  resetRun(32);const p=game.player;
  for(const path of AWAKENING_PATHS){
    p.awakening=createAwakeningState(path.id);p.energy=100;p.attackTimer=0;p.swing=null;p.attackChain=1;p.chainTimer=0;
    const s=swordAttack(p,p.x+100,p.y);if(!s||!LIVING_CHAINS[path.id])return false;
    p.awakening.form=1;if(!Number.isFinite(livingFormMovement(p)))return false;
    s.finisher=true;const c={p,enemy:new Enemy(p.x+30,p.y,"shade",1),swing:s,path,world:worldState()};
    livingFinisher(c);if(!s.identityUsed)return false;livingFinisher(c);
  }return true;
})()`),true);
console.log("Six weapon chains, form movement and one-shot finishers passed.");
