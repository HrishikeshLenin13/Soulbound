const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame(13);
assert.equal(run(`(()=>{
  game.runType="classic";resetRun(13);
  const p=game.player,enemy=new Enemy(500,270,"shade",1);
  for(const path of AWAKENING_PATHS)for(const branch of ["tempo","force"]){
    p.loadout={branch};p.awakening=createAwakeningState(path.id);
    const c={p,enemy,path,world:worldState(),swing:{form:1,finisher:true,counter:true,angle:0},ready:true,used(){}};
    if(!worldBranchFinisher(c)||worldBranchFinisher(c))return false;
    const saved=saveAwakeningState(p),restored=restoreAwakeningState(saved,8);
    if(restored.branchProc!==3.5)return false;
  }
  return true;
})()`),true);
console.log("Both transformation branches work for six paths and retain cooldowns in saves.");
