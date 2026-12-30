// Raid signatures use locked geometry, so warnings match the eventual impact.
const RAID_NAMES=["Root lattice","Cinder eruptions","Glass constellation","Undertow lanes",
  "Archive crosses","Dawn corona","Meridian cleave","Echo bloom"];
function raidShapes(index,boss,player) {
  const x=boss.x,y=boss.y,px=player.x,py=player.y;
  const circle=(x,y,r)=>({x,y,r});
  const line=(x,y,ex,ey,width)=>({x,y,ex,ey,width});
  switch(index){
    case 0:return [line(0,y,960,y,15),line(x,0,x,540,15)];
    case 1:return [circle(px,py,34),circle(px-85,py+35,30),circle(px+85,py-35,30)];
    case 2:return [circle(px,py,25),circle(px+65,py,25),circle(px,py+65,25),circle(px-65,py,25)];
    case 3:return [line(0,py-55,960,py-55,17),line(0,py+55,960,py+55,17)];
    case 4:return [line(px-100,py-100,px+100,py+100,14),line(px-100,py+100,px+100,py-100,14)];
    case 5:return [circle(x,y,55),circle(x-110,y,28),circle(x+110,y,28)];
    case 6:return [line(x,y,px,py,21),line(px,py,px+80,py-80,17)];
    default:return [circle(px,py,32),circle(x,y,42),circle((x+px)/2,(y+py)/2,30)];
  }
}
function raidShapeHits(shape,p) {
  if(shape.r)return Math.hypot(p.x-shape.x,p.y-shape.y)<shape.r+p.radius;
  return segmentHitsCircle(shape.x,shape.y,shape.ex,shape.ey,p.x,p.y,shape.width+p.radius);
}
class RaidBoss extends WorldRival {
  constructor(index,x,y,scale) {
    super(index,x,y,scale);this.maxHealth=this.health=Math.round(this.health*4.5);this.signature=[];this.form={...this.form,patterns:[this.form.patterns[0],"signature",this.form.patterns[1],"signature"]};
  }
  update(dt,player,world) {
    const before=this.state;
    super.update(dt,player,world);
    if(before!=="windup"&&this.state==="windup"&&this.pattern==="signature")
      this.signature=raidShapes(this.index,this,player);
  }
  releaseAttack(player,world) {
    if(this.pattern!=="signature")return super.releaseAttack(player,world);
    if(this.signature.some(shape=>raidShapeHits(shape,player)))player.takeDamage(this.damage+3,this.name,this);
  }
  draw(ctx) {
    if(this.pattern!=="signature"||this.state!=="windup")return super.draw(ctx);
    // The base telegraph draws a misleading line for custom signatures.
    const state=this.state;this.state="recover";super.draw(ctx);this.state=state;
    ctx.save();ctx.strokeStyle="#fb7185";ctx.fillStyle="rgba(251,113,133,.13)";ctx.lineWidth=2;
    for(const s of this.signature){
      ctx.beginPath();
      if(s.r){ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();ctx.stroke();}
      else {ctx.lineWidth=s.width*2;ctx.globalAlpha=.2;ctx.moveTo(s.x,s.y);ctx.lineTo(s.ex,s.ey);ctx.stroke();ctx.globalAlpha=1;ctx.lineWidth=2;}
    }
    ctx.restore();
  }
}
function startWorldRaid(index,difficulty=1,modifier=false,practice=false) {
  if(!WORLD_RIVALS[index]||![0,1,2].includes(difficulty))return false;
  game.worldRun={kind:"raid",region:index,rival:index,difficulty,modifier,practice,seed:worldSeed(index),
    finished:false,seals:[],hazard:null,hazardTimer:4,
    pillars:[{x:200,y:170,health:2,radius:20},{x:760,y:170,health:2,radius:20},{x:480,y:440,health:2,radius:20}]};
  game.runType="world";resetRun(game.worldRun.seed);return true;
}
function hitRaidPillars(swing,player) {
  const r=game.worldRun;if(r?.kind!=="raid"||!swing?.hitIds)return;
  for(const p of r.pillars){
    if(p.health<=0||swing.hitIds.has(p)||!checkSwordHit(swing,p,player))continue;
    swing.hitIds.add(p);p.health--;
    spawnParticles(game.particles,p.x,p.y,8,"#c4b5fd");
    if(!p.health){const boss=game.enemies.find(e=>e instanceof RaidBoss);
      if(boss){boss.phaseBreak=Math.max(boss.phaseBreak,.7);player.gainEnergy(8);}
      game.bannerText="Pillar shattered";game.bannerTime=1;
    }
  }
}
function drawRaidPillars(ctx) {
  if(game.worldRun?.kind!=="raid")return;
  ctx.save();ctx.strokeStyle="#e3c99a";ctx.fillStyle="#35275e";
  for(const p of game.worldRun.pillars)if(p.health>0){
    ctx.beginPath();ctx.moveTo(p.x,p.y-22);ctx.lineTo(p.x+16,p.y);ctx.lineTo(p.x,p.y+18);ctx.lineTo(p.x-16,p.y);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#f4f1e8";ctx.font="12px sans-serif";ctx.textAlign="center";ctx.fillText(String(p.health),p.x,p.y+4);ctx.fillStyle="#35275e";
  }
  ctx.restore();
}
function raidMenuKey(key) {
  if(game.mode==="title"&&key==="8"){
    game.mode="raid-setup";game.raidSetup={index:0,difficulty:1,modifier:false,practice:false};return true;
  }
  if(game.mode!=="raid-setup")return false;
  const s=game.raidSetup;
  if(key==="escape")game.mode="title";
  if(key==="arrowup"||key==="arrowdown")s.index=(s.index+(key==="arrowdown"?1:7))%8;
  if(key==="arrowleft"||key==="arrowright")s.difficulty=(s.difficulty+(key==="arrowright"?1:2))%3;
  if(key==="m")s.modifier=!s.modifier;
  if(key==="p")s.practice=!s.practice;
  if(key==="enter")startWorldRaid(s.index,s.difficulty,s.modifier,s.practice);
  return true;
}
function drawRaidSetup(ctx) {
  const s=game.raidSetup;
  const best=(s.practice?game.worldProgress.raidPractice:game.worldProgress.raids)?.[s.index]||0;
  drawOverlay(ctx,"Spirit raids",[WORLD_RIVALS[s.index].name,RAID_NAMES[s.index]+" · "+["Initiate","Vanguard","Master"][s.difficulty],
    "Volatile · "+(s.modifier?"On":"Off")+" · Practice · "+(s.practice?"On":"Off")+" · Best "+best+"/3",
    "↑↓ boss · ←→ difficulty · M modifier · P practice","Enter · raid / Esc · title"],"#f0abfc");
}
function drawRaidIntro(ctx,boss) {
  ctx.save();ctx.textAlign="center";ctx.font="bold 14px Trebuchet MS, sans-serif";
  ctx.fillStyle="rgba(41,45,50,.9)";ctx.fillRect(300,164,360,26);
  ctx.fillStyle="#f0abfc";ctx.fillText("Signature · "+RAID_NAMES[boss.index],480,182);
  ctx.restore();
}
