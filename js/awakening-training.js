// Training is isolated from run records and mastery. The dummy cannot be defeated.
class TrainingDummy extends Enemy {
  constructor(x,y) {
    super(x,y,"hunter",1); this.trainingDummy=true; this.spawnDelay=0;
    this.radius=19; this.timer=2; this.state="recover"; this.maxHealth=this.health=1000000;
  }
  takeHit(amount) {
    const t=game.training;
    if(t){t.hits++;t.damage+=amount;t.lastDamage=amount;t.feedbackTime=1.5;}
    this.hitFlash=.12; return false;
  }
  update(dt,player) {
    this.hitFlash=Math.max(0,this.hitFlash-dt);
    this.timer-=dt;
    if(this.timer>0)return;
    if(this.state==="telegraph"){
      player.takeDamage(8,"training strike",this);
      this.state="recover";this.timer=2;
    } else {
      this.state="telegraph";this.timer=.8;this.telegraphDuration=.8;
      this.attackAngle=Math.atan2(player.y-this.y,player.x-this.x);
    }
  }
}
function initializeTraining() {
  if(game.tutorial){initializeTutorial();return;}
  if(game.labConfig){initializeLivingLab();return;}
  game.training={hits:0,damage:0,lastDamage:0,lastTiming:"",lastParryMs:null,feedbackTime:0,seconds:0};
  game.player.level=8;game.rewardedLevel=8;game.player.bladeStage="Eternal Blade";game.player.unlockedBladeIndex=3;
  game.player.energy=game.player.maxEnergy;game.player.applyBladeStats();
  game.enemies=[new TrainingDummy(480,170)];game.bossActive=false;
  game.bannerText="Training · H refill and reset";game.bannerTime=2;
}
function updateTraining(dt) {
  if(!game.training)return;
  if(game.tutorial)updateTutorial();
  game.training.seconds+=dt;game.training.feedbackTime=Math.max(0,game.training.feedbackTime-dt);
  if(game.player.health<=0)game.player.health=game.player.maxHealth;
}
function resetTraining() {
  if(game.labConfig){initializeLivingLab();game.player.health=game.player.maxHealth;game.player.energy=game.player.maxEnergy;return;}
  if(!game.training)return;
  game.training={hits:0,damage:0,lastDamage:0,lastTiming:"",lastParryMs:null,feedbackTime:0,seconds:0};
  game.player.health=game.player.maxHealth;game.player.energy=game.player.maxEnergy;
}
function drawTraining(ctx) {
  if(game.runType!=="training"||!game.training)return;
  if(game.tutorial){drawTutorial(ctx);return;}
  if(game.labConfig){drawLivingLab(ctx);return;}
  const t=game.training;
  ctx.save();ctx.textAlign="center";ctx.fillStyle="rgba(10,8,20,.9)";ctx.fillRect(295,8,370,62);
  ctx.fillStyle="#c4b5fd";ctx.font="bold 15px Trebuchet MS, sans-serif";
  ctx.fillText("TRAINING  ·  H refill / reset",480,29);
  ctx.fillStyle="#e2e8f0";ctx.font="14px Trebuchet MS, sans-serif";
  ctx.fillText(t.hits+" hits  ·  "+t.damage+" damage  ·  "+(t.damage/Math.max(1,t.seconds)).toFixed(1)+" DPS",480,51);
  if(t.feedbackTime>0) {
    ctx.fillText("Last hit "+t.lastDamage+(t.lastTiming?" · "+t.lastTiming:""),480,86);
    if(t.lastParryMs!==null)ctx.fillText("Parry after "+t.lastParryMs+" ms",480,106);
  }
  ctx.restore();
}
