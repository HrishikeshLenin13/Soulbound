const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame(77);
assert.equal(run(`(()=>{
  const enemies=Array.from({length:200},(_,i)=>({x:Math.random()*1200-120,y:Math.random()*700-80,
    radius:5+Math.random()*26,alive:i%11!==0,spawnDelay:i%17===0?1:0}));
  const grid=new EnemySpatialIndex(64).build(enemies);
  for(let i=0;i<500;i++){
    const s={x:Math.random()*1200-120,y:Math.random()*700-80,radius:8};
    s.previousX=s.x-Math.random()*180;s.previousY=s.y-Math.random()*180;
    const candidates=grid.queryShot(s);
    const expected=enemies.map((e,j)=>e.alive&&!e.spawnDelay&&projectileHitsCircle(s,e)?j:-1).filter(j=>j>=0);
    const actual=candidates.filter(j=>projectileHitsCircle(s,enemies[j]));
    if(JSON.stringify(expected)!==JSON.stringify(actual))return false;
  }
  grid.build([]);return grid.queryShot({x:0,y:0,radius:1}).length===0;
})()`),true);
console.log("500 swept-shot grid queries match brute force, including negative cells and rebuilds.");
