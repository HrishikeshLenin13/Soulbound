// A dedicated command screen keeps war controls separate from the world map.
const WAR_OPERATIONS=[
  ["Endgame operations","g"],["War service record","h"],["War save","s"],["Territory atlas","a"],
  ["Diplomacy","d"],["War journal","b"],["War forge","i"],["War mastery","t"],["Buy ration","m"]
];
function spiritMenuKey(key) {
  if(game.mode==="spirit-war"&&key==="o"){game.mode="spirit-operations";game.warOperation=0;return true;}
  if(game.mode==="spirit-operations"){
    if(key==="escape"){game.mode="spirit-war";return true;}
    if(key==="arrowup"||key==="arrowdown")game.warOperation=(game.warOperation+(key==="arrowdown"?1:WAR_OPERATIONS.length-1))%WAR_OPERATIONS.length;
    const selected=key==="enter"?WAR_OPERATIONS[game.warOperation]:WAR_OPERATIONS.find(o=>o[1]===key);
    if(selected){game.mode="spirit-war";handleKeyDown({key:selected[1],repeat:false,preventDefault(){}});}
    return true;
  }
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
  const w = game.spirit, i = game.warFaction, f = WAR_FACTIONS[i];
  const mission = warMissions(w, i)[game.warMission];
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.fillRect(40, 24, 880, 492);
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "500 41px " + DISPLAY_FONT;
  ctx.fillText("The Spirit War", 78, 96);
  ctx.font = "14px system-ui";
  ctx.fillText("Turn " + w.turn + "  /  " + w.records.wins + " victories", 80, 125);
  const rows = [
    ["Faction", f.name + " / " + WAR_RANKS[warRank(w.reputation[i])] + " (" + w.reputation[i] + ")"],
    ["Operation", mission?.name || "No operation"],
    ["Companion", w.companion === null ? "None · unlock at Trusted" : WAR_FACTIONS[w.companion].short],
  ];
  rows.forEach(([label, value], row) => {
    const y = 177 + row * 74;
    if (game.warRow === row) {
      ctx.fillStyle = "#796232";
      ctx.fillRect(66, y - 12, 3, 42);
    }
    ctx.fillStyle = BRONZE;
    ctx.font = "600 13px system-ui";
    ctx.fillText(label, 80, y);
    ctx.fillStyle = INK;
    ctx.font = "600 20px " + DISPLAY_FONT;
    ctx.fillText(value, 80, y + 28, 438);
  });
  ctx.fillStyle = "#ded9cb";
  ctx.fillRect(550, 149, 1, 281);
  ctx.fillStyle = INK;
  ctx.font = "600 23px " + DISPLAY_FONT;
  ctx.fillText("Dispatch", 576, 176);
  ctx.font = "15px system-ui";
  wrapDispatch(ctx, f.doctrine, 576, 209, 299);
  ctx.font = "600 14px system-ui";
  ctx.fillText("Territories " + w.owners.filter(owner => owner === i).length + "   Marks " + w.marks[i], 576, 273);
  ctx.fillText("Rations " + (w.supplies[i] || 0) + "/3   /   " + f.reward, 576, 297, 299);
  ctx.font = "14px system-ui";
  wrapDispatch(ctx, warNpcStatus(w, i), 576, 337, 299);
  wrapDispatch(ctx, game.warNotice || warNpcDialogue(w, i), 576, 385, 299);
  ctx.fillStyle = STEEL;
  ctx.fillText("↑↓ Select   ←→ Change   Enter Deploy   Esc Title", 80, 481);
  ctx.restore();
}

function wrapDispatch(ctx, text, x, y, width) {
  let line = "";
  for (const word of String(text).split(" ")) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > width) {
      ctx.fillText(line, x, y);
      y += 20;
      line = word;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, y);
}

function drawSpiritOperations(ctx) {
  ctx.save();ctx.fillStyle="#303732";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#f4f1e8";ctx.font="bold 27px Georgia, serif";ctx.fillText("War operations",70,63);
  ctx.font="18px Trebuchet MS, sans-serif";
  WAR_OPERATIONS.forEach(([label],i)=>{
    ctx.fillStyle=i===game.warOperation?"#f2d190":"#ddd7c9";
    ctx.fillText((i===game.warOperation?"▸ ":"  ")+label,85+(i>=5?410:0),125+(i>=5?i-5:i)*57);
  });
  ctx.fillStyle="#ddd7c9";ctx.fillText("↑↓ select · Enter open · Esc back",70,482);ctx.restore();
}

let lastWarStatus="";
function syncWarStatus() {
  const node=document.getElementById("war-status");if(!node)return;
  const r=game.worldRun,visible=game.mode==="playing"&&r?.kind==="war";
  node.hidden=!visible;
  if(!visible){lastWarStatus="";return;}
  let text="Spirit War · Sector "+game.wave;
  if(r.battlefield){
    let secured=0;for(const p of r.battlefield.points)if(p.progress>=2)secured++;
    text+=" · Capture "+secured+"/"+r.battlefield.points.length+" · N squad orders";
  }
  else if(r.beacon)text+=" · "+(r.beacon.progress>=2?"Beacon secured":"F near beacon to capture");
  else text+=" · Defeat the commander";
  if(r.command?.mark)text+=" · Warning: commander strike marked";
  else if(r.endgame?.hazard&&!r.endgame.hazard.active)text+=" · Warning: spirit surge marked";
  else if(r.battlefield?.structures.some(t=>t.health>0&&t.timer<1.2))text+=" · Warning: turret pulse soon";
  if(r.companion)text+=" · Y companion command";
  if(text!==lastWarStatus){node.textContent=text;lastWarStatus=text;}
}
