// Companions are non-targetable support sprites, not extra combat actors.
const WAR_COMMANDS=["Assist","Guard","Recall"];
const WAR_SUPPLIES=[
  {name:"Dawn ration",health:12,energy:0},{name:"Ember ration",health:8,energy:5},
  {name:"Shade ration",health:0,energy:12},{name:"Rift ration",health:5,energy:9}
];
const WAR_ENVOYS=[
  {name:"Keeper Aven",lines:["The wards hold while we stand together.","Your dispatches have reached the council.","I will put my seal beside yours."]},
  {name:"Captain Rusk",lines:["A clear order is worth a dozen speeches.","Your victories have been noted, bladebearer.","You have earned a place beside my standard."]},
  {name:"Scout Ilen",lines:["The quiet roads have the loudest stories.","I saved you a route through the perimeter.","You know when to move and when to listen."]},
  {name:"Warden Tess",lines:["Every current has a price. Measure it.","The supply ledgers bear your name.","I can entrust the rift watch to you."]}
];
function warNpcDialogue(w,faction) {
  const e=WAR_ENVOYS[faction],visits=w.memory[faction]||0;
  return e.name+" · "+e.lines[visits>=2?2:visits];
}
function warNpcStatus(w,faction) {
  const f=WAR_FACTIONS[faction],visits=w.memory[faction]||0;
  const shifts=["at the supply desk","on the perimeter","reviewing dispatches"];
  return WAR_ENVOYS[faction].name+" · "+shifts[(w.turn+faction)%3]+" · "+(visits?visits+" shared missions":"first contact");
}
function buyWarSupply(w,faction) {
  w.supplies||=[0,0,0,0];
  if(!WAR_FACTIONS[faction]||w.marks[faction]<3||w.supplies[faction]>=3)return false;
  w.marks[faction]-=3;w.supplies[faction]++;return true;
}
function consumeWarSupply(w,faction,player) {
  if(!w.supplies?.[faction])return false;
  const supply=WAR_SUPPLIES[faction];w.supplies[faction]--;
  player.health=Math.min(player.maxHealth,player.health+supply.health);
  player.gainEnergy(supply.energy);return true;
}
function createWarCompanion(w,p) {
  const faction=w.companion;
  if(!Number.isInteger(faction)||w.reputation[faction]<7)return null;
  return {faction,x:p.x-32,y:p.y+22,command:0,cooldown:1.8,decision:0,target:null};
}
function cycleWarCommand(c) {
  if(!c)return false;
  c.command=(c.command+1)%WAR_COMMANDS.length;c.target=null;return true;
}
function updateWarCompanion(dt,world) {
  const r=game.worldRun,c=r?.companion,p=game.player;if(!c)return;
  c.cooldown=Math.max(0,c.cooldown-dt);c.decision-=dt;
  if(c.decision<=0){
    c.decision=.3;c.target=null;
    if(c.command===0){
      let best=120;
      for(const e of world.enemies)if(e.alive&&e.spawnDelay<=0){
        const d=Math.hypot(e.x-p.x,e.y-p.y);
        if(d<best){best=d;c.target=e;}
      }
    }
  }
  const side=c.command===2?-1:1;
  const tx=p.x+Math.cos(p.aimAngle+Math.PI/2)*32*side,ty=p.y+Math.sin(p.aimAngle+Math.PI/2)*32*side;
  const d=Math.hypot(tx-c.x,ty-c.y)||1,step=Math.min(d,dt*230);
  c.x+=(tx-c.x)/d*step;c.y+=(ty-c.y)/d*step;
  if(c.cooldown>0)return;
  if(c.command===0&&c.target?.alive&&Math.hypot(c.target.x-p.x,c.target.y-p.y)<120&&p.energy>=4){
    c.cooldown=2.2;p.energy-=4;
    // Secondary hit has no sword angle and cannot trigger sword on-hit chains.
    resolveHit({damage:8+Math.floor(game.spirit.reputation[c.faction]/10)*2,hitIds:new Set(),awakeningSecondary:true},
      c.target,p,world);
  }else if(c.command===1&&p.energy<p.maxEnergy){
    c.cooldown=3;p.gainEnergy(2);
  }
}
function drawWarCompanion(ctx) {
  const c=game.worldRun?.companion;if(!c)return;
  ctx.save();ctx.translate(c.x,c.y);ctx.fillStyle=WAR_FACTIONS[c.faction].color;
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,0);ctx.lineTo(0,9);ctx.lineTo(-7,0);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#181127";ctx.lineWidth=2;ctx.stroke();ctx.restore();
}
