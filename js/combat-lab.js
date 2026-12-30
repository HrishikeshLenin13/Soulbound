// The laboratory uses training mode and never awards normal progression.
const LAB_TYPES=["dummy","shade","brute","spitter","boss"];
const LAB_COUNTS=[1,4,12,50];
function labMenuKey(key) {
  if(game.mode==="title"&&key==="0"){
    game.mode="lab-setup";game.labSetup={type:0,count:0,difficulty:1,seed:42,row:0};return true;
  }
  if(game.mode==="lab-setup"){
    const s=game.labSetup;
    if(key==="escape")game.mode="title";
    if(key==="arrowup"||key==="arrowdown")s.row=(s.row+(key==="arrowdown"?1:3))%4;
    if(key==="arrowleft"||key==="arrowright"){
      const step=key==="arrowright"?1:-1;
      if(s.row===0)s.type=(s.type+step+LAB_TYPES.length)%LAB_TYPES.length;
      if(s.row===1)s.count=(s.count+step+LAB_COUNTS.length)%LAB_COUNTS.length;
      if(s.row===2)s.difficulty=(s.difficulty+step+3)%3;
      if(s.row===3)s.seed=(s.seed+step)>>>0;
    }
    if(key==="enter"){
      game.labConfig={...s};game.runType="training";resetRun(s.seed);
    }
    return true;
  }
  if(game.mode==="playing"&&game.labConfig){
    if(/^[1-6]$/.test(key)){
      labSaveComparison();game.player.awakening=createAwakeningState(AWAKENING_PATHS[Number(key)-1].id);
      game.player.applyBladeStats();return true;
    }
    if(key==="["||key==="]"){
      labSaveComparison();
      const step=key==="]"?1:-1;
      let i=game.labUpgradeIndex??-1;
      for(let n=0;n<UPGRADE_OPTIONS.length;n++){
        i=(i+step+UPGRADE_OPTIONS.length)%UPGRADE_OPTIONS.length;
        if(applyUpgrade(game.player,UPGRADE_OPTIONS[i]))break;
      }
      game.labUpgradeIndex=i;return true;
    }
    if(key==="j"||key==="k"||key==="l"){
      const m=game.training.lab,field={j:"hitboxes",k:"decisions",l:"timing"}[key];
      m[field]=!m[field];return true;
    }
  }
  return false;
}
function initializeLivingLab() {
  const c=game.labConfig;
  game.training={hits:0,damage:0,lastDamage:0,lastTiming:"",lastParryMs:null,feedbackTime:0,seconds:0,
    lab:{hitboxes:false,decisions:false,timing:false,spent:0,finishers:0,comparisons:[]}};
  game.player.level=8;game.rewardedLevel=8;game.player.bladeStage="Eternal Blade";game.player.unlockedBladeIndex=3;
  game.player.energy=game.player.maxEnergy;game.player.applyBladeStats();
  const random=dungeonRandom(c.seed),type=LAB_TYPES[c.type],count=type==="boss"?Math.min(4,LAB_COUNTS[c.count]):LAB_COUNTS[c.count];
  game.enemies=[];
  for(let i=0;i<count;i++){
    const x=80+random()*800,y=70+random()*350;
    const e=type==="dummy"?new TrainingDummy(x,y):type==="boss"?createRealmBoss(i%6,x,y,15):new Enemy(x,y,type,1+c.difficulty*3);
    if(type==="boss"){e.maxHealth=e.health=Math.round(e.health*(.8+c.difficulty*.25));e.damage+=c.difficulty*2;}
    e.spawnDelay=0;
    const original=e.takeHit.bind(e);
    e.takeHit=(amount,...args)=>{
      const before=e.health,defeated=original(amount,...args);
      const dealt=Math.max(0,before-e.health);
      if(type!=="dummy"){game.training.hits++;game.training.damage+=dealt;}
      if(defeated){e.health=e.maxHealth;e.alive=true;e.phase=1;e.phaseBreak=0;e.state="recover";e.timer=1;}
      return false;
    };
    game.enemies.push(e);
  }
  game.bossActive=false;game.bannerText="Combat laboratory";game.bannerTime=1.5;
}
function labSaveComparison() {
  const t=game.training,m=t?.lab;if(!m)return;
  m.comparisons.push({path:game.player.awakening.id,dps:t.damage/Math.max(1,t.seconds),spent:m.spent});
  if(m.comparisons.length>12)m.comparisons.shift();
  t.damage=0;t.hits=0;t.seconds=0;m.spent=0;m.finishers=0;
}
function recordLabSpend(amount) {
  if(game.labConfig&&game.training?.lab)game.training.lab.spent+=Math.max(0,amount);
}
function drawLabSetup(ctx) {
  const s=game.labSetup;
  drawOverlay(ctx,"Combat laboratory",[
    "Enemy · "+LAB_TYPES[s.type],"Count · "+LAB_COUNTS[s.count]+"  /  Difficulty · "+["Low","Medium","High"][s.difficulty],
    "Seed · "+s.seed+"  /  Selected · "+["Enemy","Count","Difficulty","Seed"][s.row],
    "↑↓ field · ←→ value · Enter start · Esc back"],"#f2d190");
}
function drawLivingLab(ctx) {
  const t=game.training,m=t?.lab;if(!m)return;
  ctx.save();ctx.fillStyle="rgba(41,45,50,.92)";ctx.fillRect(275,8,410,88);
  ctx.textAlign="center";ctx.font="bold 14px sans-serif";ctx.fillStyle="#f2d190";
  ctx.fillText("COMBAT LAB · "+(t.damage/Math.max(1,t.seconds)).toFixed(1)+" DPS",480,27);
  ctx.font="13px sans-serif";ctx.fillStyle="#e2e8f0";
  ctx.fillText(t.hits+" hits · "+m.finishers+" finishers · "+m.spent+" spirit spent",480,47);
  ctx.fillText("J hitboxes · K decisions · L timing · H reset",480,68);
  const last=m.comparisons.at(-1);
  ctx.fillText("1–6 weapon · [ ] upgrade"+(last?" · Previous "+last.dps.toFixed(1)+" DPS":""),480,86);
  if(m.hitboxes){
    ctx.strokeStyle="#f2d190";ctx.beginPath();ctx.arc(game.player.x,game.player.y,game.player.radius,0,Math.PI*2);ctx.stroke();
    for(const e of game.enemies){ctx.strokeStyle="#fb7185";ctx.beginPath();ctx.arc(e.x,e.y,e.radius,0,Math.PI*2);ctx.stroke();}
    const s=game.player.swing;if(s){ctx.strokeStyle="#fde68a";ctx.beginPath();ctx.arc(game.player.x,game.player.y,s.range,s.angle-s.arc/2,s.angle+s.arc/2);ctx.stroke();}
  }
  if(m.decisions)for(const e of game.enemies)if(e.combatMind){
    ctx.fillStyle="#fde68a";ctx.fillText(e.combatMind.intent,e.x,e.y-e.radius-8);
  }
  if(m.timing&&game.player.swing){
    const s=game.player.swing;ctx.fillStyle="#1e1b4b";ctx.fillRect(355,101,250,12);
    ctx.fillStyle="#f2d190";ctx.fillRect(355,101,250*s.progress,12);
    ctx.fillText(combatPhase(s.progress)+" · "+Math.round(s.progress*s.duration*1000)+" / "+Math.round(s.duration*1000)+" ms · Chain "+game.player.attackChain,480,129);
  }
  ctx.restore();
}
