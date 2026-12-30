// The map and story menus work with native menu buttons as well as canvas input.
const WORLD_MAP_POINTS = [
  {x:190,y:190},{x:350,y:145},{x:520,y:145},{x:325,y:300},
  {x:520,y:270},{x:660,y:315},{x:690,y:155},{x:790,y:225}
];
function worldMenuKey(key) {
  if(game.mode==="title"&&key==="j"){game.mode="world-map";game.worldSelection=0;return true;}
  if(game.mode==="title"&&key==="u"){openWorldTournament();return true;}
  if(game.mode==="title"&&key==="k"){openWorldPractice();return true;}
  if(["victory","gameover"].includes(game.mode)&&game.runType==="world"&&key==="r"){retryWorldRun();return true;}
  if(!["world-map","world-story","world-journal","world-tournament","world-practice","world-arrival"].includes(game.mode))return false;
  if(key==="escape"){game.mode=["world-story","world-journal","world-arrival"].includes(game.mode)?"world-map":"title";return true;}
  if(game.mode==="world-map"){
    if(key==="arrowup"||key==="arrowleft")game.worldSelection=(game.worldSelection+7)%8;
    if(key==="arrowdown"||key==="arrowright")game.worldSelection=(game.worldSelection+1)%8;
    if(key==="y")game.mode="world-journal";
    if(key==="v"&&game.worldProgress.discovered.includes(game.worldSelection))game.mode="world-arrival";
    if(key==="t")openWorldTournament();
    if(key==="k")openWorldPractice();
    if(key==="enter"){
      const c=worldChapterAt(game.worldProgress,game.worldSelection);
      if(c){game.worldChapter=c.id;game.worldChoice=0;game.mode="world-story";}
    }
  }else if(game.mode==="world-arrival"){
    if(key==="enter"){
      const c=worldChapterAt(game.worldProgress,game.worldSelection);
      if(c){game.worldChapter=c.id;game.worldChoice=0;game.mode="world-story";}
    }
  }else if(game.mode==="world-story"){
    if(["arrowup","arrowdown","arrowleft","arrowright"].includes(key))game.worldChoice=1-game.worldChoice;
    if(key==="enter")startWorldChapter(game.worldChapter,game.worldChoice);
  }else if(game.mode==="world-tournament"){
    if(key==="arrowleft")game.worldDifficulty=(game.worldDifficulty+2)%3;
    if(key==="arrowright")game.worldDifficulty=(game.worldDifficulty+1)%3;
    if(key==="n")game.worldTournamentSeed=(game.worldTournamentSeed+1)>>>0;
    if(key==="enter")startWorldTournament(game.worldTournamentSeed,game.worldDifficulty);
  }else if(game.mode==="world-practice"){
    if(key==="arrowup")game.worldSelection=(game.worldSelection+7)%8;
    if(key==="arrowdown")game.worldSelection=(game.worldSelection+1)%8;
    if(key==="arrowleft")game.worldDifficulty=(game.worldDifficulty+2)%3;
    if(key==="arrowright")game.worldDifficulty=(game.worldDifficulty+1)%3;
    if(key==="enter"&&!startWorldPractice(game.worldSelection,game.worldDifficulty))game.worldNotice="Defeat this rival in the campaign or tournament first.";
  }else if(game.mode==="world-journal"&&key==="y")game.mode="world-map";
  return true;
}
function openWorldTournament() {
  game.mode="world-tournament";game.worldDifficulty=1;
  game.worldTournamentSeed=(Date.now()>>>0);
}
function openWorldPractice() {game.mode="world-practice";game.worldSelection=0;game.worldDifficulty=1;game.worldNotice="";}
function worldMenuActions(state) {
  switch(state.mode){
    case "world-map":return [["Previous region","ArrowLeft"],["Next region","ArrowRight"],["Enter region","Enter"],["Journal","y"],["Fast travel","v"],["Loadout","i"],["Tournament","t"],["Rival practice","k"],["Back","Escape"]];
    case "world-arrival":return [["Enter chapter","Enter"],["Back to map","Escape"]];
    case "world-story":return [["Change decision","ArrowDown"],["Begin chapter","Enter"],["Back","Escape"]];
    case "world-journal":return [["Search","f"],["Filter","g"],["Previous page","ArrowLeft"],["Next page","ArrowRight"],["Back to map","Escape"]];
    case "world-tournament":return [["Easier","ArrowLeft"],["Harder","ArrowRight"],["New seed","n"],["Start tournament","Enter"],["Back","Escape"]];
    case "world-practice":return [["Previous rival","ArrowUp"],["Next rival","ArrowDown"],["Easier","ArrowLeft"],["Harder","ArrowRight"],["Practice","Enter"],["Back","Escape"]];
    default:return [];
  }
}
function worldMenuStatus(state) {
  if(state.mode==="world-map"){
    const r=WORLD_REGIONS[state.worldSelection],c=worldChapterAt(state.worldProgress,state.worldSelection);
    return r.name+(c?" · "+c.name:" · Locked until earlier chapters are completed");
  }
  if(state.mode==="world-story"){
    const c=WORLD_CHAPTERS[state.worldChapter];return c.name+". "+SANCTUARY_NPCS[c.npc].name+". "+c.text+" "+c.choices[state.worldChoice];
  }
  if(state.mode==="world-practice")return WORLD_RIVALS[state.worldSelection].name+" · "+["Initiate","Vanguard","Master"][state.worldDifficulty]+(state.worldProgress.rivalWins[state.worldSelection]?"":" · Locked until defeated");
  if(state.mode==="world-tournament")return "Seed "+state.worldTournamentSeed+" · "+["Initiate","Vanguard","Master"][state.worldDifficulty];
  return state.worldProgress.completed.length+" of "+WORLD_CHAPTERS.length+" chapters completed";
}
function worldMapClick(x,y) {
  if(game.mode!=="world-map")return false;
  const i=WORLD_MAP_POINTS.findIndex(p=>Math.hypot(x-p.x,y-p.y)<26);
  if(i>=0)game.worldSelection=i;
  return true;
}
function drawWorldMenu(ctx) {
  ctx.save();ctx.fillStyle="#0d0b18";ctx.fillRect(0,0,GAME_WIDTH,GAME_HEIGHT);
  ctx.fillStyle="#131022";ctx.fillRect(42,24,876,492);
  ctx.textAlign="left";ctx.font="bold 25px Trebuchet MS, sans-serif";ctx.fillStyle="#d8c8ff";
  const titles={"world-map":"The World Beyond","world-story":"Chapter briefing","world-journal":"Chronicle",
    "world-arrival":"Safe arrival","world-tournament":"Sword tournament","world-practice":"Rival practice"};
  ctx.fillText(titles[game.mode],70,65);
  ctx.font="15px Trebuchet MS, sans-serif";
  if(game.mode==="world-map"){
    ctx.strokeStyle="#57466f";ctx.lineWidth=2;
    WORLD_REGIONS.forEach((r,i)=>r.links.filter(j=>j>i).forEach(j=>{
      ctx.beginPath();ctx.moveTo(WORLD_MAP_POINTS[i].x,WORLD_MAP_POINTS[i].y);
      ctx.lineTo(WORLD_MAP_POINTS[j].x,WORLD_MAP_POINTS[j].y);ctx.stroke();
    }));
    WORLD_REGIONS.forEach((r,i)=>{
      const p=WORLD_MAP_POINTS[i],open=worldRegionUnlocked(game.worldProgress,i);
      ctx.fillStyle=open?r.ink:"#475569";ctx.beginPath();ctx.arc(p.x,p.y,i===game.worldSelection?15:10,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=open?"#e2e8f0":"#d0ccbf";ctx.textAlign="center";ctx.fillText(r.name,p.x,p.y+30);
    });
    ctx.textAlign="left";ctx.fillStyle="#e3c99a";
    ctx.fillText(worldMenuStatus(game),70,430,815);
    ctx.fillStyle="#d0ccbf";ctx.fillText("Arrows · select   Enter · travel   Y · journal   V · travel",70,482,815);
  }else if(game.mode==="world-arrival"){
    ctx.fillStyle="#e2e8f0";ctx.fillText(WORLD_REGIONS[game.worldSelection].name,70,120);
    ctx.fillText("Safe arrival · campaign progress preserved",70,160);
    ctx.fillStyle="#d0ccbf";ctx.fillText("Enter · chapter briefing  /  Esc · map",70,482);
  }else if(game.mode==="world-story"){
    const c=WORLD_CHAPTERS[game.worldChapter];
    ctx.fillStyle="#e3c99a";ctx.fillText("Chapter "+(c.id+1)+" · "+c.name,70,115);
    ctx.fillStyle="#e2e8f0";ctx.fillText(SANCTUARY_NPCS[c.npc].name+" · "+c.text,70,155,815);
    ctx.fillStyle="#d0ccbf";ctx.fillText("Trust "+worldReputation(game.worldProgress,c.npc)+" · Support at 2",90,340);
    c.choices.forEach((label,i)=>{ctx.fillStyle=i===game.worldChoice?"#f2d190":"#d0ccbf";ctx.fillText((i===game.worldChoice?"▸ ":"   ")+label,90,230+i*42);});
    ctx.fillStyle="#d0ccbf";ctx.fillText("Arrows · decision   Enter · begin   Esc · map",70,482);
  }else if(game.mode==="world-journal"){
    const entries=worldJournalEntries(game.worldProgress,game.journalQuery,game.journalFilter);
    const page=game.journalPage||0;
    entries.slice(page*12,page*12+12).forEach((c,j)=>{
      const i=c.id;
      ctx.fillStyle=game.worldProgress.completed.includes(i)?"#86efac":worldChapterUnlocked(game.worldProgress,i)?"#e2e8f0":"#64748b";
      ctx.fillText((game.worldProgress.completed.includes(i)?"✓ ":worldChapterUnlocked(game.worldProgress,i)?"▸ ":"· ")+(i+1)+". "+c.name,
        70+Math.floor(j/6)*410,115+(j%6)*48);
    });
    ctx.fillStyle="#d0ccbf";ctx.fillText("F · search  /  G · "+["All","Active","Completed"][game.journalFilter||0]+"  /  ←→ pages  /  Esc · map",70,482);
  }else{
    ctx.fillStyle="#e2e8f0";ctx.fillText(worldMenuStatus(game),70,120,810);
    if(game.mode==="world-practice")WORLD_RIVALS.forEach((r,i)=>{
      ctx.fillStyle=i===game.worldSelection?r.color:"#d0ccbf";ctx.fillText((i===game.worldSelection?"▸ ":"   ")+r.name,80,160+i*34);
    });
    else {ctx.fillText("Qualifiers · Semifinal · Championship",70,165);ctx.fillText("Three wins advance the seeded bracket.",70,195);}
    if(game.mode==="world-practice"&&game.worldNotice){ctx.fillStyle="#fda4af";ctx.fillText(game.worldNotice,70,450);}
    ctx.fillStyle="#d0ccbf";ctx.fillText("Arrows · select / difficulty   Enter · start   Esc · back",70,482);
  }
  ctx.restore();
}
const worldArenaCache=new Map();
function drawWorldArena(ctx,region) {
  if(!worldArenaCache.has(region)){
    const layer=document.createElement("canvas");layer.width=GAME_WIDTH;layer.height=GAME_HEIGHT;
    paintRealm(layer.getContext("2d"),layer,WORLD_REGIONS[region]);worldArenaCache.set(region,layer);
  }
  ctx.drawImage(worldArenaCache.get(region),0,0);
}
function drawWorldDecor(ctx) {
  drawRaidPillars(ctx);
  drawWorldConduits(ctx);
  const r=game.worldRun;if(!r)return;
  ctx.save();ctx.strokeStyle=WORLD_REGIONS[r.region].ink;
  // A sparse, deterministic layer stays behind combat warnings.
  if(!settings.reducedMotion){
    const t=r.weatherTime||0;
    ctx.globalAlpha=.22;ctx.lineWidth=1;ctx.beginPath();
    for(let i=0;i<18;i++){
      const x=(i*137.3+t*(8+r.region*2))%GAME_WIDTH;
      const y=(i*83.7+t*(12+r.region))%GAME_HEIGHT;
      ctx.moveTo(x,y);ctx.lineTo(x+3+r.region,y-3);
    }
    ctx.stroke();ctx.globalAlpha=1;
  }
  if(r.hazard){
    const h=r.hazard;ctx.globalAlpha=h.active?.7:.25;ctx.lineWidth=h.active?5:2;
    ctx.setLineDash(h.active?[]:[5,5]);ctx.beginPath();ctx.arc(h.x,h.y,h.radius,0,Math.PI*2);ctx.stroke();
  }
  if(r.kind==="campaign"&&r.seals.length<3){
    ctx.globalAlpha=.35;ctx.setLineDash([3,6]);ctx.beginPath();ctx.arc(480,270,30,0,Math.PI*2);ctx.stroke();
    const p=worldSealPoints()[r.seals.length];ctx.globalAlpha=.8;ctx.setLineDash([]);ctx.beginPath();ctx.arc(p.x,p.y,15,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle="#e2e8f0";ctx.font="12px sans-serif";ctx.textAlign="center";ctx.fillText("F · seal",p.x,p.y-20);
  }
  ctx.restore();
}
function drawWorldHud(ctx) {
  const r=game.worldRun;if(!r)return;
  const label=r.kind==="war"?"Spirit War · Sector "+game.wave+"/3":r.kind==="campaign"?"Chapter "+(r.chapter+1)+" · "+WORLD_CHAPTERS[r.chapter].name:
    r.kind==="challenge"?"Challenge · "+(r.round+1)+"/"+r.sequence.length:
    r.kind==="raid"?"Spirit raid · "+RAID_NAMES[r.rival]:
    r.kind==="tournament"?"Tournament · "+["Qualifier","Semifinal","Final"][Math.min(2,r.bracket.round)]:"Rival practice";
  ctx.save();ctx.fillStyle="rgba(41,45,50,.9)";ctx.fillRect(290,490,380,27);
  ctx.fillStyle="#ddd6fe";ctx.font="bold 15px Trebuchet MS, sans-serif";ctx.textAlign="center";
  ctx.fillText(label,480,509,360);ctx.restore();
}

function drawWorldResult(ctx) {
  const r=game.worldRun;
  if(r.kind==="war"){drawWarResult(ctx);return;}
  const label=r.kind==="war"?WAR_FACTIONS[r.faction].name:r.kind==="campaign"?WORLD_CHAPTERS[r.chapter].name:r.kind==="tournament"?"Tournament":
    r.kind==="raid"?RAID_NAMES[r.rival]:r.kind==="challenge"?CHALLENGE_TYPES[r.challengeType]:"Rival practice";
  drawOverlay(ctx,r.won?"Passage secured":"The passage closed",
    [label,"Score "+game.score,"R · retry  /  T · title"],r.won?"#f2d190":"#fb7185");
}
