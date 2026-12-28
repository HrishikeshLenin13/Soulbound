// Focused checks for release readability, pointer mapping and reduced motion.
const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run}=createGame(73);
assert.equal(run(`(() => {
  const labels=[];
  spawnDamageNumber(labels,100,100,42);
  spawnDamageNumber(labels,100,100,"CRIT 63");
  return labels[1].y<labels[0].y && labels[0].life===.9;
})()`),true);
assert.equal(run(`(() => {
  const particles=[];
  settings.reducedMotion=true;
  spawnParticles(particles,0,0,10);spawnSwordImpact(particles,0,0,0,"#fff",true);
  settings.reducedMotion=false;
  spawnSwordImpact(particles,0,0,0,"#fff",true);
  const impact=particles[0];releaseParticle(impact);
  return particles.length===1 && impact instanceof SwordImpact && !particlePool.includes(impact);
})()`),true);
assert.equal(run(`(() => {
  canvas.clientLeft=3;canvas.clientTop=3;
  canvas.getBoundingClientRect=()=>({left:10,top:20,width:486,height:276});
  updateMousePosition({clientX:253,clientY:158});
  return Math.abs(mouse.screenX-480)<.001 && Math.abs(mouse.screenY-270)<.001;
})()`),true);
console.log("Release damage labels, bounded impacts, reduced motion and bordered pointer mapping passed.");
