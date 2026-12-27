const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
for(const id of ["eclipse-fang","crimson-sovereign","stormbreaker","frostbound-oath","celestial-verdict","void-requiem"]){
  const {run}=createGame();
  run(`startAwakeningTrial("${id}",1); var p=game.player, target=game.enemies[0];`);
  assert.equal(run('target.takeHit(10000); target.health'),1);
  switch(id){
    case "eclipse-fang":
      run(`for(let i=0;i<2;i++){
        p.attackTimer=0;p.swing=null;p.awakening.stepCooldown=0;p.energy=100;
        airStepAttack(p,p.x+100,p.y);resolveHit(p.swing,target,p,worldState());
        p.attackTimer=0;p.swing=null;
        const s=swordAttack(p,target.x,target.y);s.finisher=true;resolveHit(s,target,p,worldState());
      }`);break;
    case "crimson-sovereign":
      run(`for(let i=0;i<2;i++){
        p.swing=null;p.guardCooldown=0;p.attackTimer=0;p.aimAngle=0;
        startGuard(p);tryPerfectParry(p,{x:p.x+50,y:p.y});
        const s=swordAttack(p,p.x+50,p.y);resolveHit(s,target,p,worldState());
      }`);break;
    case "stormbreaker":
      run('for(const b of TRIAL_BEACONS){p.x=b.x;p.y=b.y;updateAwakeningTrial(.01);}');break;
    case "frostbound-oath":
      run(`for(let i=0;i<2;i++){
        AWAKENING_TECHNIQUES.barrier({p,swing:{angle:0}});p.takeDamage(10,"test");
      } updateAwakeningTrial(12);`);break;
    case "celestial-verdict":
      run(`for(let i=0;i<4;i++){
        const shots=[{x:target.x,y:target.y,life:1,radius:5,damage:1,owner:"player",source:"spirit-blast"}];
        resolveProjectileHits(shots,[target],p,worldState());
      }`);break;
    case "void-requiem":
      run(`p.health=p.maxHealth*.4;target.x=480;target.y=170;
        for(let i=0;i<3;i++){
          game.enemies[1].x=490;game.enemies[1].y=170;
          AWAKENING_TECHNIQUES.pull({enemy:target,p,world:worldState(),path:activeAwakening(p)});
        }
        p.swing=null;p.attackTimer=0;resolveHit(swordAttack(p,target.x,target.y),target,p,worldState());
      `);break;
  }
  assert.equal(run('trialGoalsMet()'),true,id+" objectives");
  run('target.takeHit(10000);updateAwakeningTrial(.01)');
  assert.equal(run('game.mode'),"victory",id);
  assert.equal(run('game.mastery.claimed[game.trial.id].includes(9)'),true);
  run('var first=game.mastery.progress[game.trial.id].trial;startAwakeningTrial(game.trial.id,2);game.trial.counts={};for(const [e,n] of TRIALS[game.trial.id].goals)game.trial.counts[e]=n;game.enemies[0].takeHit(10000);updateAwakeningTrial(.01);');
  assert.equal(run('game.mastery.progress[game.trial.id].trial'),1);
  run('startAwakeningTrial(game.trial.id,0);updateAwakeningTrial(76)');
  assert.equal(run('game.mode'),"gameover");
}
console.log("All six trial objectives, victory, retry, timeout and one-time rewards passed.");
