// Battlefield squads are support units. Enemies target the player as usual.
const WAR_ORDERS=["Rally","Advance","Hold"];
function createWarBattlefield(faction,wave) {
  return {order:0,reinforcements:0,timer:8,
    points:(wave===1?[[240,160],[480,380],[720,160]]:[[290,350],[670,190]])
      .map(([x,y])=>({x,y,progress:0,active:false})),
    structures:[{x:480,y:115,health:3,timer:3,flash:0}],
    squads:[{x:420,y:300,cooldown:1,slot:0},{x:520,y:320,cooldown:2,slot:1},
      {x:460,y:360,cooldown:2.5,slot:2}]};
}
function spiritBattleReady(b) {return !b||b.points.every(p=>p.progress>=2);}
function interactWarBattlefield(b,p) {
  const point=b.points.find(v=>v.progress<2&&Math.hypot(v.x-p.x,v.y-p.y)<=36);
  if(!point)return false;
  point.active=true;return true;
}
function cycleWarOrder(b) {
  if(!b)return false;
  b.order=(b.order+1)%WAR_ORDERS.length;return true;
}
function updateWarBattlefield(dt,world) {
  const r=game.worldRun,b=r?.battlefield,p=game.player;if(!b)return;
  for(const point of b.points){
    if(!point.active||point.progress>=2)continue;
    const contested=world.enemies.some(e=>e.alive&&Math.hypot(e.x-point.x,e.y-point.y)<65);
    const near=Math.hypot(p.x-point.x,p.y-point.y)<=45;
    point.progress=Math.max(0,Math.min(2,point.progress+(near&&!contested?dt:-dt*.5)));
  }
  for(const s of b.structures){
    if(s.health<=0)continue;
    s.timer-=dt;s.flash=Math.max(0,s.flash-dt);
    if(s.timer<=0){
      if(Math.hypot(p.x-s.x,p.y-s.y)<42)p.takeDamage(9,"Spirit turret",s);
      s.timer=3.5;s.flash=.25;
    }
  }
  b.timer-=dt;
  if(b.timer<=0&&b.reinforcements<2&&world.enemies.length&&world.enemies.length<14){
    b.timer=9;b.reinforcements++;
    const pool=WAR_POOLS[r.faction];
    for(let i=0;i<3;i++){
      const e=createRealmEnemy(pool[(b.reinforcements+i)%pool.length],i%2?920:40,120+i*140,1+Math.floor(game.spirit.turn/5));
      e.spawnDelay=.65;world.enemies.push(e);
    }
    game.bannerText="Enemy reinforcements";game.bannerTime=1.2;
  }
  for(const squad of b.squads){
    const targetPoint=b.order===1?b.points.find(v=>v.progress<2):null;
    const anchor=targetPoint||p,angle=squad.slot*Math.PI*2/3;
    const x=Math.max(15,Math.min(945,anchor.x+Math.cos(angle)*40));
    const y=Math.max(15,Math.min(525,anchor.y+Math.sin(angle)*40));
    const d=Math.hypot(x-squad.x,y-squad.y)||1,step=Math.min(d,dt*155);
    squad.x+=(x-squad.x)/d*step;squad.y+=(y-squad.y)/d*step;
    squad.cooldown-=dt;
    if(squad.cooldown>0||b.order===2)continue;
    squad.cooldown=2.5;
    let target=null,best=110;
    for(const e of world.enemies){
      if(!e.alive||e.spawnDelay>0)continue;
      const distance=Math.hypot(e.x-squad.x,e.y-squad.y);
      if(distance<best){best=distance;target=e;}
    }
    if(target)resolveHit({damage:6,hitIds:new Set(),awakeningSecondary:true},target,p,world);
  }
}
function hitSpiritStructures(swing,player) {
  const b=game.worldRun?.battlefield;if(!b||!swing?.hitIds)return;
  for(const s of b.structures){
    if(s.health<=0||swing.hitIds.has(s)||!checkSwordHit(swing,{...s,radius:18},player))continue;
    swing.hitIds.add(s);s.health--;
    if(!s.health){player.gainEnergy(8);game.bannerText="Turret destroyed";game.bannerTime=1;}
  }
}
function drawSpiritBattlefield(ctx) {
  const r=game.worldRun,b=r?.battlefield;if(!b)return;
  const color=WAR_FACTIONS[r.faction].color;
  ctx.save();ctx.textAlign="center";ctx.font="bold 12px sans-serif";
  for(const point of b.points){
    ctx.strokeStyle=point.progress>=2?"#86efac":color;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(point.x,point.y,25,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(point.x,point.y,30,-Math.PI/2,-Math.PI/2+Math.PI*point.progress);ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle;ctx.fillText(point.progress>=2?"Held":"F · capture",point.x,point.y-35);
  }
  for(const s of b.structures)if(s.health>0){
    ctx.strokeStyle="#fb7185";ctx.lineWidth=2;ctx.strokeRect(s.x-14,s.y-14,28,28);
    ctx.fillStyle="#fb7185";ctx.fillText("Turret "+s.health,s.x,s.y-20);
    ctx.setLineDash([4,5]);ctx.beginPath();ctx.arc(s.x,s.y,42,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  }
  for(const s of b.squads){
    ctx.fillStyle=color;
    for(let i=0;i<3;i++){
      const x=s.x+(i-1)*9,y=s.y+Math.abs(i-1)*7;
      ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+4,y+4);ctx.lineTo(x-4,y+4);ctx.closePath();ctx.fill();
    }
  }
  ctx.restore();
}
