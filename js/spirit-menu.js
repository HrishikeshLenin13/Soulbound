// A dedicated command screen keeps war controls separate from the world map.
function spiritMenuKey(key) {
  if(game.mode==="title"&&key===";"){
    game.mode="spirit-war";game.warFaction=0;game.warRow=0;game.warMission=0;game.warCompanionChoice=0;return true;
  }
  if(["victory","gameover"].includes(game.mode)&&game.worldRun?.kind==="war"&&key==="r"){
    const r=game.worldRun;
    if(r.endgame){game.warFaction=r.faction;startWarEndgame(r.endgame.type);return true;}
    const m=warMissions(game.spirit,r.faction).find(x=>x.region===r.mission.region&&x.type===r.mission.type);
    if(m)startSpiritMission(r.faction,m.region,m.type,r.story,r.battle);
    else {game.mode="spirit-war";game.warFaction=r.faction;game.warRow=0;game.warMission=0;}
    return true;
  }
  if(game.mode!=="spirit-war")return false;
  if(key==="escape"){game.mode="title";return true;}
  if(key==="arrowup"||key==="arrowdown")game.warRow=(game.warRow+(key==="arrowdown"?1:2))%3;
  if(key==="arrowleft"||key==="arrowright"){
    const step=key==="arrowright"?1:-1;
    if(game.warRow===0){game.warFaction=(game.warFaction+step+4)%4;game.warMission=0;}
    else if(game.warRow===1){
      const n=warMissions(game.spirit,game.warFaction).length;
      game.warMission=(game.warMission+step+n)%n;
    }else{
      const options=warCompanionOptions(game.spirit),i=options.indexOf(game.spirit.companion);
      game.spirit.companion=options[(Math.max(0,i)+step+options.length)%options.length];saveSpiritWar(game.spirit);
    }
  }
  if(key==="v"){
    const m=warMissions(game.spirit,game.warFaction)[game.warMission];
    if(m)startSpiritMission(game.warFaction,m.region,m.type,null,true);return true;
  }
  if(key==="m"){
    const ok=buyWarSupply(game.spirit,game.warFaction);
    game.warNotice=ok?"Ration purchased":"Need 3 marks or free supply space";
    if(ok)saveSpiritWar(game.spirit);return true;
  }
  if(key==="enter"){
    const m=warMissions(game.spirit,game.warFaction)[game.warMission];
    if(m)startSpiritMission(game.warFaction,m.region,m.type);
  }
  return true;
}
function warCompanionOptions(w) {
  return [null,...WAR_FACTIONS.map((_,i)=>i).filter(i=>w.reputation[i]>=7)];
}
function spiritMenuStatus() {
  const f=WAR_FACTIONS[game.warFaction||0],w=game.spirit;
  return f.name+" · "+WAR_RANKS[warRank(w.reputation[game.warFaction||0])]+" · turn "+w.turn;
}
function drawSpiritMenu(ctx) {
  const w=game.spirit,i=game.warFaction,f=WAR_FACTIONS[i],missions=warMissions(w,i),m=missions[game.warMission];
  ctx.save();ctx.fillStyle="rgba(9,7,19,.98)";ctx.fillRect(45,24,870,490);
  ctx.textAlign="left";ctx.fillStyle="#e7c6ff";ctx.font="bold 30px Trebuchet MS, sans-serif";
  ctx.fillText("The Spirit War",90,75);ctx.font="16px Trebuchet MS, sans-serif";
  ctx.fillStyle="#b8a8cf";ctx.fillText("Command board · turn "+w.turn+" · "+w.records.wins+" victories",90,112);
  const rows=[
    ["Faction",f.name+" · "+WAR_RANKS[warRank(w.reputation[i])]+" ("+w.reputation[i]+")"],
    ["Operation",m?.name||"No operation"],
    ["Companion",w.companion===null?"None · unlock at Trusted":WAR_FACTIONS[w.companion].short]
  ];
  rows.forEach(([label,value],row)=>{
    const y=155+row*66;
    ctx.fillStyle=game.warRow===row?"#67e8f9":"#a89db8";ctx.fillText((game.warRow===row?"▸ ":"  ")+label,90,y);
    ctx.fillStyle=f.color;ctx.font="bold 19px Trebuchet MS, sans-serif";ctx.fillText(value,110,y+25,740);ctx.font="16px Trebuchet MS, sans-serif";
  });
  ctx.fillStyle="#d7cbea";ctx.fillText(f.doctrine,90,367,760);
  ctx.fillStyle="#a89db8";ctx.fillText("Territories: "+w.owners.filter(o=>o===i).length+" · Marks: "+w.marks[i]+" · "+f.reward,90,398);
  ctx.fillText(warNpcStatus(w,i)+" · Rations "+(w.supplies[i]||0)+"/3",90,425,770);
  ctx.fillText(game.warNotice||"G · endgame   V · battle   T · mastery   M · ration",90,450,770);
  ctx.fillText("↑↓ select row   ←→ change   Enter · deploy   Esc · title",90,480);ctx.restore();
}
