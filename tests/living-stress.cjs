// CPU-only stress profile. Use node --expose-gc for less noisy heap deltas.
const {createGame}=require("./harness.cjs");
const {performance}=require("node:perf_hooks");
for(const count of [50,100,200]){
  const {run}=createGame(123);
  const result=run(`(()=>{
    resetRun(123);game.runType="training";game.enemies=[];
    for(let i=0;i<${count};i++){
      const e=new Enemy(25+Math.random()*910,25+Math.random()*490,["shade","brute","spitter"][i%3],1);
      e.spawnDelay=0;game.enemies.push(e);
    }
    const shots=Array.from({length:80},()=>{const x=Math.random()*960,y=Math.random()*540;
      return {x,y,previousX:x-30,previousY:y-15,radius:5};});
    const grid=new EnemySpatialIndex();return {shots,grid,enemies:game.enemies};
  })()`);
  const {shots,grid,enemies}=result;
  const brute=()=>{let hits=0;for(const s of shots)for(const e of enemies)if(runHit(s,e))hits++;return hits;};
  const {runHit,step}=run(`({runHit:projectileHitsCircle,step:()=>updatePlaying(1/60)})`);
  const indexed=()=>{grid.build(enemies);let hits=0;for(const s of shots)for(const i of grid.queryShot(s))if(runHit(s,enemies[i]))hits++;return hits;};
  if(brute()!==indexed())throw Error("Collision mismatch");
  const measure=(fn,n)=>{for(let i=0;i<5;i++)fn();const start=performance.now();for(let i=0;i<n;i++)fn();return +((performance.now()-start)/n).toFixed(3);};
  const bruteMs=measure(brute,100),gridMs=measure(indexed,100);
  global.gc?.();const before=process.memoryUsage().heapUsed;
  const updateMs=measure(step,120);global.gc?.();
  console.log(JSON.stringify({enemies:count,shots:80,bruteMs,gridMs,updateMs,heapDeltaKiB:Math.round((process.memoryUsage().heapUsed-before)/1024)}));
}
