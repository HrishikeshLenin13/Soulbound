// Input-policy simulation, not human playtesting. Optional arguments select a seed.
const {createGame}=require("./harness.cjs");
const seed=Number(process.argv[2]||7);
const practice=process.argv.includes("--rivals");
const paths=["eclipse-fang","crimson-sovereign","stormbreaker","frostbound-oath","celestial-verdict","void-requiem"];
for(const path of paths)for(let boss=0;boss<8;boss++){
  const {run}=createGame(seed);
  const result=run(`(()=>{
    game.mastery.selected=${JSON.stringify(path)};
    if(${practice}){game.worldProgress.rivalWins[${boss}]=1;startWorldPractice(${boss},1);}
    else startWorldRaid(${boss},1,false);
    let elapsed=0,damage=0,next=0,phases=new Set();
    const p=game.player,original=p.takeDamage.bind(p);
    p.takeDamage=(...args)=>{const before=p.health,result=original(...args);damage+=Math.max(0,before-p.health);return result;};
    while(elapsed<150&&!["victory","gameover"].includes(game.mode)){
      if(game.mode==="upgrade"){applyUpgrade(p,game.choices[0]);game.mode="playing";continue;}
      const e=game.enemies.find(e=>e.alive);
      if(e){
        phases.add(e.phase);mouse.x=e.x;mouse.y=e.y;mouse.down=true;
        const angle=Math.atan2(e.y-p.y,e.x-p.x),dist=Math.hypot(e.x-p.x,e.y-p.y);
        const radial=dist>p.swordRange*.77?1:dist<30?-1:0;
        const dx=Math.cos(angle)*radial-Math.sin(angle)*.75,dy=Math.sin(angle)*radial+Math.cos(angle)*.75;
        keys.d=dx>.3;keys.a=dx<-.3;keys.s=dy>.3;keys.w=dy<-.3;
        if(e.state==="windup"&&e.timer<.16&&p.dashCooldown<=0)dash(p,keys);
        if(p.awakening.form===0&&p.energy>=24)activateAwakening(p);
        if(elapsed>=next){
          if(p.energy>=80)castUltimate(p,game.enemies,worldState());
          else if(dist>p.swordRange)castEnergyBlast(p,mouse.x,mouse.y,game.projectiles);
          next=elapsed+.6;
        }
      }else{mouse.down=false;clearMovementKeys();}
      updatePlaying(1/60);elapsed+=1/60;
    }
    return {outcome:game.mode,seconds:Math.round(elapsed),damage:Math.round(damage),phases:[...phases]};
  })()`);
  console.log(JSON.stringify({path,boss,seed,...result}));
}
