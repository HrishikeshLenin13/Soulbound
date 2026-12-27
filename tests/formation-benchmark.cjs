// Microbenchmark only: compare temporary formation targets with a reusable output object.
const {performance}=require("node:perf_hooks");
const {run}=require("./harness.cjs").createGame();
const result=run(`(()=>{
  const e=new Enemy(100,100,"shade",1),p=game.player,out={x:0,y:0};e.formationCount=8;
  function sample(reuse){
    let checksum=0;const start=Date.now();
    for(let i=0;i<1000000;i++){e.formationSlot=i%8;const t=worldFormationTarget(e,p,reuse?out:undefined);checksum+=t.x+t.y;}
    return {ms:Date.now()-start,checksum};
  }
  sample(false);sample(true);
  return {allocating:sample(false),reusing:sample(true)};
})()`);
if(result.allocating.checksum!==result.reusing.checksum)throw Error("Target mismatch");
console.log(JSON.stringify(result));
