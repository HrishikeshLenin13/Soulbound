// Spirit War missions reuse the established world combat loop and boss classes.
const WAR_POOLS=[
  ["seraph","bulwark","sniper"],["cinder","brute","caller"],
  ["shadeblade","thorn","riftcaller"],["iceeye","oracle","wisp"]
];
const WAR_COMMANDERS=[4,1,3,6];
function startSpiritMission(faction,region,type,story=null,battle=false) {
  const mission=warMissions(game.spirit,faction).find(m=>m.region===region&&m.type===type);
  if(!mission)return false;
  game.worldRun={kind:"war",faction,mission,region,seed:(game.spirit.seed^Math.imul(game.spirit.turn+1,7919)^region)>>>0,
    seals:[],finished:false,hazard:null,hazardTimer:1000,beacon:null,story,battle,battlefield:null,metrics:createWarMetrics()};
  game.runType="world";resetRun(game.worldRun.seed);
  applyDungeonEquipment(game.player,{equipped:warGearLoadout(game.spirit.gear)});
  game.worldRun.companion=createWarCompanion(game.spirit,game.player);
  consumeWarSupply(game.spirit,faction,game.player);saveSpiritWar(game.spirit);return true;
}
function beginSpiritWave(wave) {
  const r=game.worldRun;
  if(r.endgame&&r.endgame.type!==0){beginWarEndgameWave(wave);return;}
  game.wave=wave;game.realmIndex=-1;game.intermission=0;
  r.command=null;
  r.battlefield=r.battle&&wave<3?createWarBattlefield(r.faction,wave):null;
  r.beacon={x:wave===1?300:660,y:wave===1?190:350,progress:0,active:false};
  if(r.battlefield)r.beacon=null;
  if(wave===3){
    r.beacon=null;
    const boss=new WorldRival(WAR_COMMANDERS[r.faction],480,105,1.15+game.spirit.turn*.015);
    boss.maxHealth=boss.health=Math.round(boss.health*1.8);
    game.enemies=[boss];game.bossActive=true;
    if(r.battle){
      for(let i=0;i<2;i++){
        const escort=createRealmEnemy(WAR_POOLS[r.faction][i],i?790:170,180,3);
        escort.formationSlot=i;escort.formationCount=2;game.enemies.push(escort);
      }
    }
    game.bannerText=WAR_FACTIONS[r.faction].short+" commander · "+boss.name;
  }else{
    const pool=WAR_POOLS[r.faction],count=4+wave+Math.min(4,Math.floor(game.spirit.turn/3));
    game.enemies=[];
    for(let i=0;i<count;i++){
      const type=pool[(Math.floor(encounterRandom()*pool.length)+(r.story?.choice||0))%pool.length];
      const enemy=createRealmEnemy(type,i%2?910:50,70+encounterRandom()*400,1+Math.floor(game.spirit.turn/5));
      enemy.formationSlot=i;enemy.formationCount=count;game.enemies.push(enemy);
    }
    game.bossActive=false;game.bannerText=r.battle?"Capture the points · F nearby":"Capture the spirit beacon · F nearby";
  }
  game.bannerTime=1.8;
}
function interactSpiritBeacon() {
  if(game.worldRun?.battlefield)return interactWarBattlefield(game.worldRun.battlefield,game.player);
  const b=game.worldRun?.beacon,p=game.player;
  if(!b||b.progress>=2||Math.hypot(p.x-b.x,p.y-b.y)>36)return false;
  b.active=true;return true;
}
function tickSpiritBeacon(dt) {
  const b=game.worldRun?.beacon;if(!b||!b.active||b.progress>=2)return;
  const p=game.player;
  const contested=game.enemies.some(e=>e.alive&&Math.hypot(e.x-b.x,e.y-b.y)<65);
  if(Math.hypot(p.x-b.x,p.y-b.y)>45||contested){b.progress=Math.max(0,b.progress-dt*.5);return;}
  b.progress=Math.min(2,b.progress+dt);
  if(b.progress>=2){playWarCue("capture");game.player.gainEnergy(12);game.bannerText="Beacon secured";game.bannerTime=1;}
}
function updateSpiritEncounter() {
  const r=game.worldRun;
  if(!r||r.finished)return;
  if(r.endgame&&r.endgame.type!==0){updateWarEndgame();return;}
  if(game.player.health<=0){finishWorldRun(false);return;}
  if(!spiritBattleReady(r.battlefield))return;
  if(game.enemies.length||game.intermission>0||game.bannerTime>.2||r.beacon?.progress<2)return;
  if(game.wave<3){
    game.player.health=Math.min(game.player.maxHealth,game.player.health+12);
    game.player.gainEnergy(10);game.score+=150*game.wave;
    game.intermission=1.2;game.bannerTime=1;game.bannerText="Sector secured";return;
  }
  finishWorldRun(true);
}
function drawSpiritBeacon(ctx) {
  const r=game.worldRun;if(r?.kind!=="war"||!r.beacon)return;
  const b=r.beacon,colour=WAR_FACTIONS[r.faction].color;
  ctx.save();ctx.strokeStyle=colour;ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,29,0,Math.PI*2);ctx.stroke();
  ctx.lineWidth=4;ctx.beginPath();ctx.arc(b.x,b.y,33,-Math.PI/2,-Math.PI/2+Math.PI*2*b.progress/2);ctx.stroke();
  ctx.font="bold 13px sans-serif";ctx.textAlign="center";ctx.fillStyle=colour;
  ctx.fillText(b.progress>=2?"Secured":b.active?"Hold · clear enemies":"F · capture",b.x,b.y-40);
  ctx.restore();
}
