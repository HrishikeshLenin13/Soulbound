// Trials use real combat events. Their targets never award normal XP, loot or kills.
const TRIALS = {
  "eclipse-fang": {name:"Veil Pursuit", goals:[["mobility",2,"Land 2 air-step or dash strikes"],["finisher",2,"Land 2 finishers"]], pattern:"drift"},
  "crimson-sovereign": {name:"Crimson Mirror", goals:[["parry",2,"Perfectly parry 2 shots"],["counter",2,"Land 2 counters"]], pattern:"mirror"},
  stormbreaker: {name:"Thunder Circuit", goals:[["beacon",3,"Reach 3 beacons in order"]], pattern:"circuit"},
  "frostbound-oath": {name:"Winter Vigil", goals:[["barrier",2,"Block 2 attacks with barriers"],["survive",12,"Survive 12 seconds"]], pattern:"vigil"},
  "celestial-verdict": {name:"Solar Marksman", goals:[["ranged",4,"Land 4 ranged attacks"]], pattern:"range"},
  "void-requiem": {name:"Hollow Bargain", goals:[["pull",3,"Pull 3 enemies"],["risk",1,"Strike below half health"]], pattern:"hollow"},
};
const TRIAL_DIFFICULTIES = [
  {name:"Initiate", time:75, windup:1.15, damage:7, score:1},
  {name:"Vanguard", time:60, windup:.9, damage:10, score:1.5},
  {name:"Master", time:45, windup:.7, damage:13, score:2},
];
const TRIAL_BEACONS = [{x:180,y:150},{x:770,y:170},{x:480,y:420}];
class TrialSentinel extends Enemy {
  constructor(x,y, index=0) {
    super(x,y,"hunter",1);
    this.index=index; this.trainingDummy=true; this.spawnDelay=0;
    this.radius=index?12:19; this.maxHealth=this.health=index?120:320;
    this.homeX=x; this.homeY=y; this.clock=index*.35;
    this.state="recover"; this.timer=1.1+index*.4;
  }
  takeHit(amount) {
    if(!this.alive)return false;
    const trial=game.trial;
    this.hitFlash=.12;
    this.health=Math.max(trialGoalsMet()?0:1,this.health-amount);
    if(!this.health) {
      this.alive=false;
      if(this.index===0)trial.defeated=true;
    }
    return false;
  }
  update(dt,player,world) {
    const trial=game.trial, config=TRIAL_DIFFICULTIES[trial.difficulty];
    this.hitFlash=Math.max(0,this.hitFlash-dt); this.clock+=dt;
    if(trial.pattern==="drift" || trial.pattern==="range") {
      this.x=this.homeX+Math.sin(this.clock*(trial.pattern==="drift"?1.5:.8))*65;
      this.y=this.homeY+Math.cos(this.clock)*20;
    }
    this.timer-=dt;
    if(this.timer>0)return;
    if(this.state==="telegraph") {
      const angle=this.attackAngle;
      world.projectiles.push({x:this.x,y:this.y,vx:Math.cos(angle)*175,vy:Math.sin(angle)*175,
        radius:5,damage:config.damage,life:4,owner:"enemy",source:"Trial bolt",color:"#fb7185"});
      this.state="recover";this.timer=trial.pattern==="vigil"?.55:1.15;
    } else {
      this.state="telegraph";this.telegraphDuration=config.windup;this.timer=config.windup;
      this.attackAngle=Math.atan2(player.y-this.y,player.x-this.x);
    }
  }
  draw(ctx,lowDetail=false) {
    super.draw(ctx,lowDetail);
    if(this.state!=="telegraph")return;
    ctx.save();ctx.strokeStyle="#fb7185";ctx.globalAlpha=.8;ctx.setLineDash([5,7]);
    ctx.beginPath();ctx.moveTo(this.x,this.y);
    ctx.lineTo(this.x+Math.cos(this.attackAngle)*250,this.y+Math.sin(this.attackAngle)*250);
    ctx.stroke();ctx.restore();
  }
}
function trialGoalsMet() {
  const t=game.trial;
  return !!t && TRIALS[t.id].goals.every(([event,goal])=>(t.counts[event]||0)>=goal);
}
function recordTrialEvent(event,id) {
  const t=game.trial;
  if(game.runType!=="trial"||!t||t.finished||id!==t.id||!TRIALS[t.id].goals.some(([key])=>key===event))return;
  t.counts[event]=(t.counts[event]||0)+1;
}
function startAwakeningTrial(id,difficulty=0) {
  if(!TRIALS[id])return false;
  game.trialPath=id;game.trialDifficulty=Math.max(0,Math.min(2,Math.floor(difficulty)||0));
  game.runType="trial";resetRun();return true;
}
function initializeAwakeningTrial() {
  const id=game.trialPath, difficulty=game.trialDifficulty||0;
  game.trial={id,difficulty,pattern:TRIALS[id].pattern,counts:{},seconds:0,defeated:false,finished:false};
  const p=game.player;
  p.awakening=createAwakeningState(id);p.level=8;p.bladeStage="Eternal Blade";p.unlockedBladeIndex=3;
  p.applyBladeStats();p.energy=p.maxEnergy;
  game.enemies=[new TrialSentinel(480,170)];
  if(["circuit","hollow"].includes(game.trial.pattern)) {
    game.enemies.push(new TrialSentinel(420,180,1),new TrialSentinel(540,180,2));
  }
  game.bossActive=false;game.bannerText=TRIALS[id].name;game.bannerTime=1.8;
}
function updateAwakeningTrial(dt) {
  const t=game.trial;if(!t||t.finished)return;
  t.seconds+=dt;
  // Trials supply a small steady spirit income for their required techniques.
  game.player.gainEnergy(3*dt);
  if(t.pattern==="vigil")t.counts.survive=Math.floor(t.seconds);
  if(t.pattern==="circuit") {
    const point=TRIAL_BEACONS[t.counts.beacon||0];
    if(point&&Math.hypot(game.player.x-point.x,game.player.y-point.y)<25)recordTrialEvent("beacon",t.id);
  }
  if(game.player.health<=0||t.seconds>=TRIAL_DIFFICULTIES[t.difficulty].time)finishAwakeningTrial(false);
  else if(t.defeated&&trialGoalsMet())finishAwakeningTrial(true);
}
function finishAwakeningTrial(won) {
  const t=game.trial;if(!t||t.finished)return;
  t.finished=true;t.won=won;
  const config=TRIAL_DIFFICULTIES[t.difficulty];
  t.score=won?Math.max(1,Math.round((1000+game.player.health*5-t.seconds*8)*config.score)):0;
  const old=game.mastery.trials[t.id]||{score:0,scores:{}};
  old.scores||={};
  if(won) {
    const first=!old.score;
    old.score=Math.max(old.score,t.score);
    old.scores[t.difficulty]=Math.max(old.scores[t.difficulty]||0,t.score);
    game.mastery.trials[t.id]=old;
    if(first) {
      // The completion is earned once, even when a different difficulty is replayed.
      const counts=game.mastery.progress[t.id]||={};
      counts.trial=1;
      const claimed=game.mastery.claimed[t.id]||=[];
      if(!claimed.includes(9))claimed.push(9);
    }
    saveAwakeningMastery(game.mastery);
  }
  game.score=t.score;game.mode=won?"victory":"gameover";
  if(!won)endAwakening(game.player);
}
function trialMenuKey(key) {
  if(game.mode==="title"&&key==="l"){
    game.mode="trials";game.trialSelection=0;game.trialDifficulty=0;return true;
  }
  if(game.mode!=="trials")return false;
  if(key==="escape"||key==="l")game.mode="title";
  if(key==="arrowup")game.trialSelection=(game.trialSelection+5)%6;
  if(key==="arrowdown")game.trialSelection=(game.trialSelection+1)%6;
  if(key==="arrowleft")game.trialDifficulty=(game.trialDifficulty+2)%3;
  if(key==="arrowright")game.trialDifficulty=(game.trialDifficulty+1)%3;
  if(key==="enter")startAwakeningTrial(AWAKENING_PATHS[game.trialSelection].id,game.trialDifficulty);
  return true;
}
function trialMenuStatus() {
  const p=AWAKENING_PATHS[game.trialSelection],t=TRIALS[p.id];
  return t.name+". "+TRIAL_DIFFICULTIES[game.trialDifficulty].name+". "+t.goals.map(g=>g[2]).join(". ");
}
function drawTrialMenu(ctx) {
  const i=game.trialSelection,p=AWAKENING_PATHS[i],t=TRIALS[p.id];
  ctx.save();ctx.fillStyle="rgba(9,7,19,.97)";ctx.fillRect(52,28,856,484);
  ctx.textAlign="left";ctx.fillStyle="#c4b5fd";ctx.font="bold 25px Trebuchet MS, sans-serif";
  ctx.fillText("Awakening trials",84,72);ctx.font="17px Trebuchet MS, sans-serif";
  AWAKENING_PATHS.forEach((path,n)=>{
    ctx.fillStyle=n===i?path.color:"#94a3b8";
    ctx.fillText((n===i?"▸ ":"   ")+path.name,88,120+n*44);
  });
  ctx.fillStyle=p.color;ctx.font="bold 22px Trebuchet MS, sans-serif";ctx.fillText(t.name,405,125);
  ctx.font="16px Trebuchet MS, sans-serif";ctx.fillStyle="#e2e8f0";
  t.goals.forEach((g,n)=>ctx.fillText(g[2],405,170+n*28,475));
  ctx.fillText("Then defeat the central sentinel.",405,250,475);
  ctx.fillText("Difficulty · "+TRIAL_DIFFICULTIES[game.trialDifficulty].name,405,295);
  ctx.fillText("Best · "+(game.mastery.trials[p.id]?.scores?.[game.trialDifficulty]||0),405,330);
  ctx.fillStyle="#94a3b8";ctx.fillText("Up/down · trial   Left/right · difficulty   Enter · start   Esc · back",84,480);
  ctx.restore();
}
function drawTrialHud(ctx) {
  const t=game.trial;if(game.runType!=="trial"||!t)return;
  ctx.save();ctx.textAlign="center";ctx.fillStyle="rgba(9,7,19,.9)";ctx.fillRect(285,8,390,65);
  ctx.fillStyle="#e9d5ff";ctx.font="bold 15px Trebuchet MS, sans-serif";
  ctx.fillText(TRIALS[t.id].name+" · "+Math.max(0,Math.ceil(TRIAL_DIFFICULTIES[t.difficulty].time-t.seconds))+"s",480,28);
  ctx.font="14px Trebuchet MS, sans-serif";ctx.fillStyle="#cbd5e1";
  ctx.fillText(trialGoalsMet()?"Defeat the central sentinel":
    TRIALS[t.id].goals.map(([key,n,label])=>label+" "+Math.min(n,t.counts[key]||0)+"/"+n).join(" · "),480,51,370);
  if(t.pattern==="circuit") {
    const b=TRIAL_BEACONS[t.counts.beacon||0];
    if(b){ctx.strokeStyle="#67e8f9";ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,23,0,Math.PI*2);ctx.stroke();}
  }
  ctx.restore();
}
function drawTrialResult(ctx) {
  const t=game.trial; if(!t)return;
  drawOverlay(ctx,t.won?"Trial complete":"Trial failed",[
    TRIALS[t.id].name+" · "+TRIAL_DIFFICULTIES[t.difficulty].name,
    t.won?"Score "+t.score+" · Best "+(game.mastery.trials[t.id]?.scores?.[t.difficulty]||0):
      "Complete the objectives before time runs out.",
    "R · retry  /  T · title"
  ],t.won?"#67e8f9":"#fb7185");
}
