// Seeded input-policy encounters, using the real update and combat systems.
// These results describe this bot, not human difficulty.
const {createGame}=require("./harness.cjs");
const count=Number(process.argv[2]||1000),base=Number(process.argv[3]||61000);
if(!Number.isInteger(count)||count<1)throw Error("Expected positive encounter count");
const totals=new Map();let timeouts=0;
for(let n=0;n<count;n++){
  const seed=(base+n)>>>0,{run}=createGame(seed);
  const result=run(`(()=>{
    const n=${n},seed=${seed},path=AWAKENING_PATHS[n%6].id,scenario=Math.floor(n/6)%10;
    setReplayEnabled(false);game.runType="endless";resetRun(seed);
    const p=game.player,level=[3,6,8][Math.floor(n/60)%3];p.awakening=createAwakeningState(path);p.level=level;
    game.rewardedLevel=level;p.unlockedBladeIndex=level===3?1:level===6?2:3;p.bladeStage=BLADE_ORDER[p.unlockedBladeIndex];p.applyBladeStats();
    const upgrades=[["precision","ruin"],["vitality","counter"],["swift","conduit"],["focus","glacier"]][Math.floor(n/60)%4];
    for(const id of upgrades){const u=UPGRADE_OPTIONS.find(x=>x.id===id);if(u)applyUpgrade(p,u);}
    game.intermission=100000;game.bannerTime=100000;
    game.enemies=scenario<6?[createRealmBoss(scenario,480,120,15)]:
      Array.from({length:4+scenario-6},(_,i)=>createRealmEnemy(["wisp","thorn","sniper","mender"][(i+scenario)%4],100+(i*151)%750,90+(i*89)%350,8));
    for(const e of game.enemies)e.spawnDelay=0;
    let damage=0,elapsed=0,next=0;const phases=new Set();
    const take=p.takeDamage.bind(p);
    p.takeDamage=(...args)=>{const before=p.health,r=take(...args);damage+=Math.max(0,before-p.health);return r;};
    const dt=1/60;
    while(elapsed<45&&["playing","upgrade"].includes(game.mode)&&game.enemies.some(e=>e.alive)){
      if(game.mode==="upgrade"){applyUpgrade(p,game.choices[0]);game.mode="playing";continue;}
      const e=game.enemies.find(e=>e.alive);
      phases.add(e.phase||1);mouse.x=e.x;mouse.y=e.y;mouse.down=true;
      const angle=Math.atan2(e.y-p.y,e.x-p.x),dist=Math.hypot(e.x-p.x,e.y-p.y);
      const radial=dist>p.swordRange*.75?1:dist<30?-1:0;
      const dx=Math.cos(angle)*radial-Math.sin(angle)*.7,dy=Math.sin(angle)*radial+Math.cos(angle)*.7;
      keys.d=dx>.3;keys.a=dx<-.3;keys.s=dy>.3;keys.w=dy<-.3;
      keys.g=e.state==="windup"&&e.timer<.22&&dist<90;
      if(e.state==="windup"&&e.timer<.16&&p.dashCooldown<=0)dash(p,keys);
      if(!p.awakening.form&&p.energy>=24)activateAwakening(p);
      if(elapsed>=next){
        if(p.energy>=80)castUltimate(p,game.enemies,worldState());
        else if(dist>p.swordRange)castEnergyBlast(p,mouse.x,mouse.y,game.projectiles);
        next=elapsed+.6;
      }
      updatePlaying(dt);elapsed+=dt;
    }
    const won=!game.enemies.some(e=>e.alive);
    return {path,scenario,level,won,alive:p.health>0,seconds:Math.round(elapsed*10)/10,damage:Math.round(damage),phases:phases.size};
  })()`);
  if(!result.won&&result.alive)timeouts++;
  const key=result.path+"/"+result.scenario;
  const t=totals.get(key)||{encounters:0,wins:0,seconds:0,damage:0,phases:0};
  t.encounters++;t.wins+=Number(result.won);t.seconds+=result.seconds;t.damage+=result.damage;t.phases+=result.phases;totals.set(key,t);
  if((n+1)%100===0)console.error("Simulated "+(n+1)+"/"+count);
}
console.log(JSON.stringify({count,base,timeouts,scenarios:[...totals].map(([key,t])=>({key,encounters:t.encounters,wins:t.wins,
  meanSeconds:+(t.seconds/t.encounters).toFixed(1),meanDamage:+(t.damage/t.encounters).toFixed(1),meanPhases:+(t.phases/t.encounters).toFixed(1)}))},null,2));
