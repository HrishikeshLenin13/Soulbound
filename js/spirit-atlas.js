// Diplomatic agreements are symmetric and expire on simulation turns.
function warPair(a,b) {return [Math.min(a,b),Math.max(a,b)].join(":");}
function warTruceActive(w,a,b) {return (w.truces?.[warPair(a,b)]||0)>w.turn;}
function negotiateWarTruce(w,a,b) {
  if(!WAR_FACTIONS[a]||!WAR_FACTIONS[b]||warRelation(a,b)!=="hostile"||
    warTruceActive(w,a,b)||w.marks[a]<3)return false;
  w.truces||={};w.marks[a]-=3;w.truces[warPair(a,b)]=w.turn+5;return true;
}
function decodeWarTruces(raw,turn) {
  const result={};
  for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){
    const key=warPair(a,b),until=raw?.[key];
    if(warRelation(a,b)==="hostile"&&Number.isInteger(until)&&until>turn&&until<=turn+5)result[key]=until;
  }
  return result;
}
function spiritAtlasKey(key) {
  if(game.mode==="spirit-war"&&key==="a"){game.mode="spirit-atlas";game.warRegion=0;return true;}
  if(game.mode==="spirit-war"&&key==="d"){game.mode="spirit-diplomacy";game.warEnvoy=(game.warFaction+1)%4;game.warNotice="";return true;}
  if(game.mode==="spirit-atlas"){
    if(key==="escape")game.mode="spirit-war";
    if(["arrowleft","arrowup"].includes(key))game.warRegion=(game.warRegion+7)%8;
    if(["arrowright","arrowdown"].includes(key))game.warRegion=(game.warRegion+1)%8;
    return true;
  }
  if(game.mode!=="spirit-diplomacy")return false;
  if(key==="escape"){game.mode="spirit-war";return true;}
  if(["arrowleft","arrowup","arrowright","arrowdown"].includes(key)){
    const step=["arrowright","arrowdown"].includes(key)?1:-1;
    game.warEnvoy=(game.warEnvoy+step+4)%4;
  }
  if(key==="enter"){
    const ok=negotiateWarTruce(game.spirit,game.warFaction,game.warEnvoy);
    game.warNotice=ok?"Five-turn truce signed":"Truce unavailable or insufficient marks";
    if(ok)saveSpiritWar(game.spirit);
  }
  return true;
}
function drawSpiritAtlas(ctx) {
  const w=game.spirit,i=game.warRegion,points=WORLD_MAP_POINTS;
  ctx.save();ctx.fillStyle="#100d20";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#e7c6ff";ctx.font="bold 27px Trebuchet MS, sans-serif";ctx.fillText("Territory atlas",70,63);
  ctx.lineWidth=2;
  WORLD_REGIONS.forEach((r,j)=>{
    const p=points[j];ctx.strokeStyle="#4e4266";
    for(const n of r.links)if(n>j){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(points[n].x,points[n].y);ctx.stroke();}
  });
  points.forEach((p,j)=>{
    const owner=w.owners[j];ctx.fillStyle=owner===null?"#9385a8":WAR_FACTIONS[owner].color;
    ctx.beginPath();ctx.arc(p.x,p.y,j===i?14:9,0,Math.PI*2);ctx.fill();
    if(j===i){ctx.strokeStyle="#fff";ctx.beginPath();ctx.arc(p.x,p.y,19,0,Math.PI*2);ctx.stroke();}
    ctx.font="13px Trebuchet MS, sans-serif";ctx.textAlign="center";ctx.fillText(WORLD_REGIONS[j].name,p.x,p.y+27,140);
  });
  ctx.textAlign="left";ctx.font="17px Trebuchet MS, sans-serif";ctx.fillStyle="#d7cbea";
  ctx.fillText(WORLD_REGIONS[i].name+" · "+(w.owners[i]===null?"Contested":WAR_FACTIONS[w.owners[i]].name),70,397,810);
  ctx.fillText("Yield "+warRegionYield(i)+" · Routes · "+warNeighbors(i).map(n=>WORLD_REGIONS[n].name).join(", "),70,427,810);
  ctx.fillStyle="#b8a8cf";ctx.fillText("Arrows · territory   Esc · command board",70,482);ctx.restore();
}
function drawSpiritDiplomacy(ctx) {
  const w=game.spirit,a=game.warFaction,b=game.warEnvoy;
  ctx.save();ctx.fillStyle="#100d20";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#e7c6ff";ctx.font="bold 27px Trebuchet MS, sans-serif";ctx.fillText("Diplomatic dispatch",70,63);
  ctx.font="17px Trebuchet MS, sans-serif";
  WAR_FACTIONS.forEach((f,i)=>{
    const relation=warTruceActive(w,a,i)?"Truce · "+(w.truces[warPair(a,i)]-w.turn)+" turns":warRelation(a,i);
    ctx.fillStyle=i===b?"#67e8f9":f.color;
    ctx.fillText((i===b?"▸ ":"  ")+f.name+" · "+relation+" · standing "+w.reputation[i],90,125+i*55,780);
  });
  ctx.fillStyle="#b8a8cf";ctx.fillText("Sponsor · "+WAR_FACTIONS[a].name+" · "+w.marks[a]+" marks · "+w.stockpiles[a]+" supplies",90,375);
  ctx.fillText(game.warNotice||"A truce costs 3 sponsor marks and lasts 5 turns.",90,410);
  ctx.fillText("Arrows · envoy   Enter · negotiate   Esc · back",90,482);ctx.restore();
}
