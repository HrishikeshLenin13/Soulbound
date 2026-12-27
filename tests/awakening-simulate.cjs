// Deterministic input-policy simulation. This is not a human playtest.
const {createGame}=require("./harness.cjs");
const seeds=process.argv.slice(2).map(Number);
if(!seeds.length)seeds.push(7,19);
const paths=["eclipse-fang","crimson-sovereign","stormbreaker","frostbound-oath","celestial-verdict","void-requiem"];
for(const id of paths) for(const build of ["power","spirit"]) {
  const results=[];
  for(const seed of seeds) {
    const {run}=createGame(seed);
    const result=run(`(() => {
      game.mastery.selected=${JSON.stringify(id)};game.runType="classic";resetRun(${seed});
      settings.volume=0;
      let elapsed=0,taken=0,dealt=0,action=0,parries=0,forms=0;
      const hit=Enemy.prototype.takeHit;
      Enemy.prototype.takeHit=function(n,...args){
        const before=this.health, result=hit.call(this,n,...args);
        dealt+=Math.max(0,before-this.health);return result;
      };
      const damage=game.player.takeDamage.bind(game.player);
      game.player.takeDamage=(...args)=>{
        const before=game.player.health,result=damage(...args);
        if(result)taken+=before-game.player.health;return result;
      };
      const preferred=${JSON.stringify(build==="power"?["power","resonance","swift","vitality","siphon","flux"]:["siphon","flux","focus","vitality","resonance","power"])};
      const dt=1/120;
      while(elapsed<360&&!["victory","gameover"].includes(game.mode)){
        if(game.mode==="upgrade"){
          const choice=[...game.choices].sort((a,b)=>(preferred.includes(a.id)?preferred.indexOf(a.id):99)-(preferred.includes(b.id)?preferred.indexOf(b.id):99))[0];
          applyUpgrade(game.player,choice);game.mode="playing";continue;
        }
        const p=game.player;
        let enemy=null,dist=Infinity;
        for(const e of game.enemies)if(e.alive){
          const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<dist){enemy=e;dist=d;}
        }
        if(enemy){
          mouse.x=enemy.x;mouse.y=enemy.y;mouse.down=true;
          const angle=Math.atan2(enemy.y-p.y,enemy.x-p.x);
          const radial=dist>p.swordRange*.76?1:dist<28?-1:0;
          const dx=Math.cos(angle)*radial-Math.sin(angle)*.65,dy=Math.sin(angle)*radial+Math.cos(angle)*.65;
          keys.d=dx>.3;keys.a=dx<-.3;keys.s=dy>.3;keys.w=dy<-.3;
          if(enemy.state==="telegraph"&&enemy.timer<.12&&dist<enemy.attackRange+18){
            p.aimAngle=angle;if(startGuard(p))parries++;
          }
          if(p.awakening.form===0&&p.level>=6&&p.energy>=84&&activateAwakening(p)){
            activateAwakening(p,true);forms++;
          }else if(p.awakening.form===0&&p.level>=3&&p.energy>=24&&activateAwakening(p))forms++;
          if(elapsed>action){
            if(p.health<p.maxHealth*.5&&dist<55)dash(p,keys);
            else if(dist>p.swordRange&&p.energy>=p.blastCost+24)castEnergyBlast(p,mouse.x,mouse.y,game.projectiles);
            action=elapsed+.6;
          }
        }else {mouse.down=false;clearMovementKeys();}
        updatePlaying(dt);elapsed+=dt;
      }
      return {outcome:game.mode,seconds:Math.round(elapsed),level:game.player.level,
        wave:game.wave,damageDealt:dealt,damageTaken:taken,forms,guardAttempts:parries};
    })()`);
    results.push({seed,...result});
  }
  const mean=key=>Math.round(results.reduce((n,r)=>n+r[key],0)/results.length);
  console.log(JSON.stringify({path:id,build,wins:results.filter(r=>r.outcome==="victory").length,
    runs:results.length,meanSeconds:mean("seconds"),meanDamageDealt:mean("damageDealt"),
    meanDamageTaken:mean("damageTaken"),results}));
}
