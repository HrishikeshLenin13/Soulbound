const assert = require("node:assert/strict");
const {createGame} = require("./harness.cjs");
const {run} = createGame(8);
assert.equal(run(`(() => {
  for (const path of AWAKENING_PATHS) {
    game.runType="classic"; resetRun(8);
    const p=game.player;
    p.awakening=createAwakeningState(path.id); p.energy=100; p.level=1;
    if (activateAwakening(p)) return false;
    p.level=6;
    if (!activateAwakening(p) || p.energy!==76 || p.awakening.form!==1) return false;
    if (!activateAwakening(p,true) || p.energy!==16 || p.awakening.form!==2) return false;
    const enemy=new Enemy(p.x+30,p.y,"hunter",1); enemy.spawnDelay=0;
    game.enemies=[enemy];
    const swing=swordAttack(p,enemy.x,enemy.y);
    if (!swing || swing.path!==path.id || swing.form!==2) return false;
    resolveHit(swing,enemy,p,worldState());
    p.swing=null; p.attackTimer=0; p.energy=100;
    const charged=swordAttack(p,enemy.x,enemy.y,true);
    if (!charged || p.energy!==100-path.chargeCost) return false;
    p.swing=null; p.attackTimer=0;
    if (swordAttack(p,enemy.x,enemy.y,true)) return false;
    tickAwakening(p,8);
    if (p.awakening.form || p.awakening.cooldown!==18 || activateAwakening(p)) return false;
    tickAwakening(p,19);
    if (!activateAwakening(p) || !activateAwakening(p) || p.awakening.form) return false;
  }
  return AWAKENING_PATHS.length===6;
})()`), true);
assert.equal(run(`(() => {
  resetRun(1); const p=game.player;
  p.awakening=createAwakeningState("crimson-sovereign"); p.invulnTimer=0; p.aimAngle=0;
  if (!startGuard(p)) return false;
  const hp=p.health;
  if(p.takeDamage(20,"test",{x:p.x+30,y:p.y}) || p.health!==hp || !p.counterTimer) return false;
  p.guardCooldown=0; startGuard(p); p.invulnTimer=0;
  return p.takeDamage(20,"rear",{x:p.x-30,y:p.y}) && p.health<hp;
})()`), true);
console.log("Six awakening paths, forms, costs, cooldowns and directional parries passed.");
