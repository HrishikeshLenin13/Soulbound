// The tutorial runs inside the isolated training mode and uses real combat inputs.
const TUTORIAL_STEPS=[
  ["Move","Move around with WASD, arrow keys or the touch arrows."],
  ["Attack","Aim at the dummy and click or hold. On touch, press the arena."],
  ["Parry","Aim at the dummy. Press G or Parry just as its warning flashes."],
  ["Dash","Press Space or Dash to evade."],
  ["Upgrade","Choose one of the three blessings."],
  ["Transform","Press E or Form to awaken your sword."]
];
function tutorialMenuKey(key) {
  if(game.mode==="title"&&key==="f1"){
    game.tutorial={step:0,startX:0,startY:0,hits:0,upgrade:false};
    game.labConfig=null;game.runType="training";resetRun(62);return true;
  }
  if(["playing","paused"].includes(game.mode)&&(key==="f1"||key==="?")){
    game.controlsReturn=game.mode;game.mode="controls";
    mouse.down=false;mouse.charging=false;mouse.attackBuffer=0;clearMovementKeys();return true;
  }
  if(game.mode==="controls"){
    if(["escape","f1","?","p"].includes(key))game.mode=game.controlsReturn||"paused";
    else if(key==="t"&&game.tutorial)returnToTitle();
    return true;
  }
  if(game.mode==="tutorial-complete"){
    if(key==="enter"||key==="1"){
      game.tutorial=null;game.runType="adventure";resetRun();
    }else if(key==="escape"||key==="t")returnToTitle();
    return true;
  }
  if(game.tutorial&&game.mode==="playing"&&key==="escape"){returnToTitle();return true;}
  return false;
}
function initializeTutorial() {
  const t=game.tutorial,p=game.player;
  game.training={hits:0,damage:0,lastDamage:0,lastTiming:"",lastParryMs:null,feedbackTime:0,seconds:0};
  p.level=3;game.rewardedLevel=3;p.unlockedBladeIndex=1;p.bladeStage="Awakened Blade";
  p.awakening=createAwakeningState(game.mastery.selected||"eclipse-fang");
  p.energy=p.maxEnergy;p.invulnTimer=0;p.applyBladeStats();
  t.startX=p.x;t.startY=p.y;
  const dummy=new TrainingDummy(p.x+48,p.y);
  dummy.update=(dt,player)=>{
    if(t.step!==2)return;
    dummy.timer-=dt;
    if(dummy.timer>0)return;
    if(dummy.state==="telegraph"){
      if(Math.hypot(dummy.x-player.x,dummy.y-player.y)<110)player.takeDamage(6,"tutorial strike",dummy);
      dummy.state="recover";dummy.timer=1.5;
    }else{
      dummy.state="telegraph";dummy.timer=.8;dummy.telegraphDuration=.8;
      dummy.attackAngle=Math.atan2(player.y-dummy.y,player.x-dummy.x);
    }
  };
  game.enemies=[dummy];game.bossActive=false;game.bannerTime=0;
}
function advanceTutorial() {
  const t=game.tutorial;if(!t)return;
  t.step++;
  t.hits=game.training?.hits||0;
  if(t.step===2){
    game.player.counterTimer=0;game.player.guardCooldown=0;
    const e=game.enemies[0];e.x=game.player.x+60;e.y=game.player.y;e.state="recover";e.timer=1;
  }
  if(t.step===4){
    game.choices=["power","vitality","swift"].map(id=>UPGRADE_OPTIONS.find(u=>u.id===id));
    game.mode="upgrade";
  }
  if(t.step>=TUTORIAL_STEPS.length){
    game.mode="tutorial-complete";mouse.down=false;clearMovementKeys();
  }
}
function updateTutorial() {
  const t=game.tutorial,p=game.player;if(!t)return;
  if(t.step===0&&Math.hypot(p.x-t.startX,p.y-t.startY)>=35)advanceTutorial();
  else if(t.step===1&&game.training.hits>t.hits)advanceTutorial();
  else if(t.step===2&&p.counterTimer>0)advanceTutorial();
  else if(t.step===3&&p.dashTimer>0)advanceTutorial();
  else if(t.step===5&&p.awakening.form>0)advanceTutorial();
}
function drawTutorial(ctx) {
  const t=game.tutorial;if(!t||!TUTORIAL_STEPS[t.step])return;
  const [title,description]=TUTORIAL_STEPS[t.step];
  ctx.save();ctx.fillStyle="rgba(12,10,24,.94)";ctx.fillRect(120,380,720,88);
  ctx.textAlign="center";ctx.fillStyle="#67e8f9";ctx.font="bold 18px sans-serif";
  ctx.fillText((t.step+1)+"/"+TUTORIAL_STEPS.length+" · "+title,480,406);
  ctx.fillStyle="#e2e8f0";ctx.font="15px sans-serif";ctx.fillText(description,480,432,690);
  ctx.fillStyle="#a5b4fc";ctx.font="12px sans-serif";ctx.fillText("Esc to skip · F1 for controls",480,455);
  ctx.restore();
}
function drawControlsReference(ctx) {
  ctx.save();ctx.fillStyle="#100e20";ctx.fillRect(80,24,800,492);ctx.textAlign="left";
  ctx.fillStyle="#67e8f9";ctx.font="bold 26px sans-serif";ctx.fillText("Combat controls",112,65);
  ctx.fillStyle="#e2e8f0";ctx.font="16px sans-serif";
  const lines=["WASD / arrows · Move","Mouse / touch arena · Aim and attack",
    "Hold right mouse / Charge · Heavy strike","G / Parry · Guard toward an incoming attack",
    "Space / Dash · Evade","Q / Blast · Spirit projectile","E / Form · Transform   ·   R / Ultimate",
    "1–3 · Choose an upgrade   ·   P · Pause","F1 / Esc · Return"];
  lines.forEach((line,i)=>ctx.fillText(line,112,104+i*43));ctx.restore();
}

// Descriptions are shared by the title screen and accessible menu.
const MODE_DESCRIPTIONS={
  classic:"Seven arena waves and the Soul Warden.",
  adventure:"Travel through five realms and face their bosses.",
  endless:"Survive escalating waves and repeating realm bosses.",
  dungeon:"Explore connected rooms, loot and fight a dungeon boss.",
  "j":"Explore the World Beyond campaign and its rival encounters.",
  "u":"Enter a seeded tournament of rival fights.",
  "k":"Practice unlocked rivals without a campaign run.",
  "6":"Generate a multi-floor expedition from a seed.",
  "8":"Challenge a spirit raid with arena pillars.",
  "9":"Enter a restricted challenge and record your score."
};
function initTutorialKeys(){
  if(typeof document.addEventListener!=="function")return;
  document.addEventListener("keydown",event=>{
    if(event.key==="F1"&&event.target?.closest?.("[data-menu-controls]")){
      event.preventDefault();event.stopPropagation();handleKeyDown(event);
    }
  },true);
}
initTutorialKeys();
