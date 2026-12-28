// CPU-only benchmark of the real update loop. Run with node tests/spirit-benchmark.cjs.
const {performance}=require("node:perf_hooks");
const {createGame}=require("./harness.cjs");
for(const count of [50,100,200]){
  const {run}=createGame(42);
  const step=run(`(()=>{
    game.warFaction=0;startSpiritMission(0,2,"defend",null,true);
    game.enemies=[];
    for(let i=0;i<${count};i++){
      const e=createRealmEnemy(["wisp","thorn","sniper","cinder"][i%4],25+Math.random()*910,25+Math.random()*490,2);
      e.spawnDelay=0;game.enemies.push(e);
    }
    return ()=>{game.player.invulnTimer=100;updatePlaying(1/120);};
  })()`);
  for(let i=0;i<60;i++)step();
  const samples=[];
  for(let i=0;i<180;i++){const start=performance.now();step();samples.push(performance.now()-start);}
  samples.sort((a,b)=>a-b);
  console.log(JSON.stringify({actors:count,steps:180,p50Ms:+samples[90].toFixed(3),p95Ms:+samples[170].toFixed(3)}));
}
