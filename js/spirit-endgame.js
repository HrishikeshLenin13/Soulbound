// Endgame formats share the combat loop but use different objectives and records.
const WAR_ENDGAMES=[
  ["Border war","Capture battlefield points and defeat the commander.",3],
  ["Commander hunt","Defeat three commanders without a refill between fights.",3],
  ["Spirit raid","Survive three signature-pattern raid bosses.",3],
  ["Challenge tower","Climb five seeded enemy floors with shifting hazards.",5],
  ["Daily dispatch","Three encounters seeded by the UTC date.",3],
  ["Restricted oath","Complete three encounters with a fixed sword path.",3],
  ["Survival gauntlet","Survive six escalating waves with no intermission healing.",6],
  ["Master's trial","Land three finishers and defeat the final commander.",3]
].map(([name,description,stages],id)=>({id,name,description,stages}));
function warDailySeed(date=new Date()) {
  let h=2166136261;
  for(const c of date.toISOString().slice(0,10))h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
function decodeWarEndgame(raw) {
  const records={};
  for(const mode of WAR_ENDGAMES){
    const entry=raw?.[mode.id];
    if(entry&&Number.isInteger(entry.wins)&&entry.wins>=0)records[mode.id]={
      wins:warInt(entry.wins),best:warInt(entry.best),day:typeof entry.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(entry.day)?entry.day:""};
  }
  return records;
}
function startWarEndgame(type) {
  const mode=WAR_ENDGAMES[type];if(!mode)return false;
  const f=game.warFaction,home=WAR_FACTIONS[f].home;
  const day=new Date().toISOString().slice(0,10);
  const seed=type===4?warDailySeed():game.spirit.seed;
  if(!startSpiritMission(f,home,"defend",null,type===0))return false;
  const r=game.worldRun;r.endgame={type,seed,day,finishers:0,hazard:null,timer:4};
  // Reset with the encounter seed before combat begins.
  r.seed=seed;resetRun(seed);
  r.companion=createWarCompanion(game.spirit,game.player);
  applyDungeonEquipment(game.player,{equipped:warGearLoadout(game.spirit.gear)});
  if(type===5){
    game.player.awakening=createAwakeningState(AWAKENING_PATHS[warDailySeed()%6].id);
    game.player.applyBladeStats();
  }
  return true;
}
function beginWarEndgameWave(wave) {
  const r=game.worldRun,e=r.endgame,type=e.type,mode=WAR_ENDGAMES[type];
  game.wave=wave;game.realmIndex=-1;game.intermission=0;r.beacon=null;r.battlefield=null;e.hazard=null;e.timer=4;
  const random=warRandom(e.seed^Math.imul(wave,7919));
  const commander=type===1||type===2||wave===mode.stages;
  if(commander){
    const index=(WAR_COMMANDERS[r.faction]+wave-1)%WORLD_RIVALS.length;
    const scale=1.05+wave*.08;
    const boss=type===2?new RaidBoss(index,480,110,scale):new WorldRival(index,480,110,scale);
    if(type!==2)boss.maxHealth=boss.health=Math.round(boss.health*(type===1?1.3:1.8));
    game.enemies=[boss];game.bossActive=true;game.bannerText=boss.name;
  }else{
    const pool=WAR_POOLS[r.faction],count=4+wave*2;
    game.enemies=[];
    for(let i=0;i<count;i++){
      const angle=(i/count)*Math.PI*2+random()*.2;
      const x=480+Math.cos(angle)*Math.min(410,280+wave*22),y=270+Math.sin(angle)*215;
      const enemy=createRealmEnemy(pool[Math.floor(random()*pool.length)],x,y,1+Math.floor(wave/2));
      enemy.formationSlot=i;enemy.formationCount=count;game.enemies.push(enemy);
    }
    game.bossActive=false;game.bannerText=mode.name+" · Floor "+wave;
  }
  game.bannerTime=1.6;
}
function tickWarEndgame(dt) {
  const e=game.worldRun?.endgame;if(!e||![3,4,6].includes(e.type))return;
  e.timer-=dt;
  if(e.timer<=0&&!e.hazard){
    // Derive location from an encounter-local counter, not render time.
    e.pulse=(e.pulse||0)+1;
    const pulse=warRandom(e.seed^Math.imul(e.pulse,104729)^game.wave);
    e.hazard={x:80+pulse()*800,y:100+pulse()*350,time:1.3,active:false};
  }
  const h=e.hazard;if(!h)return;
  h.time-=dt;
  if(h.time<=0&&!h.active){
    h.active=true;h.time=.4;
    if(Math.hypot(game.player.x-h.x,game.player.y-h.y)<42)game.player.takeDamage(10,"Spirit surge",h);
  }else if(h.active&&h.time<=0){e.hazard=null;e.timer=4.5;}
}
function updateWarEndgame() {
  const r=game.worldRun,e=r.endgame,mode=WAR_ENDGAMES[e.type];
  if(game.player.health<=0){finishWorldRun(false);return;}
  if(game.enemies.length||game.intermission>0||game.bannerTime>.2)return;
  if(game.wave<mode.stages){
    game.intermission=1.2;game.bannerText="Stage cleared";game.bannerTime=1;return;
  }
  finishWorldRun(e.type!==7||e.finishers>=3);
}
function recordWarEndgame(w,r,won,score) {
  if(!r.endgame||!won)return;
  const e=r.endgame,old=w.endgame[e.type]||{wins:0,best:0,day:""};
  w.endgame[e.type]={wins:old.wins+1,best:Math.max(old.best,score),day:e.day};
}
function spiritEndgameKey(key) {
  if(game.mode==="spirit-war"&&key==="g"){game.mode="spirit-endgame";game.warEndgame=0;return true;}
  if(game.mode!=="spirit-endgame")return false;
  if(key==="escape"){game.mode="spirit-war";return true;}
  if(key==="arrowup"||key==="arrowdown")game.warEndgame=(game.warEndgame+(key==="arrowdown"?1:7))%8;
  if(key==="enter")startWarEndgame(game.warEndgame);
  return true;
}
function drawSpiritEndgame(ctx) {
  const m=WAR_ENDGAMES[game.warEndgame],record=game.spirit.endgame[m.id];
  ctx.save();ctx.fillStyle="#100d20";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#e7c6ff";ctx.font="bold 27px Trebuchet MS, sans-serif";ctx.fillText("War operations · endgame",70,63);
  ctx.font="17px Trebuchet MS, sans-serif";
  WAR_ENDGAMES.forEach((entry,i)=>{
    ctx.fillStyle=i===m.id?"#67e8f9":"#b8a8cf";ctx.fillText((i===m.id?"▸ ":"  ")+entry.name,80,112+i*42);
  });
  ctx.fillStyle="#d7cbea";ctx.fillText(m.description,420,160,450);
  ctx.fillText("Wins "+(record?.wins||0)+" · Best "+(record?.best||0),420,205);
  ctx.fillStyle="#b8a8cf";ctx.fillText("↑↓ select · Enter deploy · Esc back",70,482);ctx.restore();
}
function drawWarEndgameHazard(ctx) {
  const h=game.worldRun?.endgame?.hazard;if(!h)return;
  ctx.save();ctx.strokeStyle=h.active?"#fb7185":"#fbbf24";ctx.lineWidth=h.active?5:2;
  ctx.setLineDash(h.active?[]:[5,5]);ctx.beginPath();ctx.arc(h.x,h.y,42,0,Math.PI*2);ctx.stroke();ctx.restore();
}
