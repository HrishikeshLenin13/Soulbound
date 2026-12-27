// Daily seeds use UTC so all offline installations share the same encounter order.
const CHALLENGE_TYPES=["Daily rift","Boss rush","Restricted oath"];
function dailyChallengeSeed(date=new Date()) {
  const day=date.toISOString().slice(0,10);
  let hash=2166136261;
  for(const c of day)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return hash>>>0;
}
function challengeSequence(seed,count=3) {
  const random=createSeededRandom(seed),list=WORLD_RIVALS.map((_,i)=>i);
  for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
  return list.slice(0,count);
}
function startWorldChallenge(type,seed=dailyChallengeSeed()) {
  if(!Number.isInteger(type)||type<0||type>2)return false;
  const sequence=challengeSequence(seed,type===1?8:3);
  game.worldRun={kind:"challenge",challengeType:type,region:sequence[0],seed:seed>>>0,sequence,round:0,
    difficulty:type===1?1:0,finished:false,seals:[],hazard:null,hazardTimer:4};
  game.runType="world";resetRun(seed);
  return true;
}
function challengeMenuKey(key) {
  if(game.mode==="title"&&key==="9"){game.mode="challenge-setup";game.challengeSelection=0;return true;}
  if(game.mode!=="challenge-setup")return false;
  if(key==="escape")game.mode="title";
  if(key==="arrowup"||key==="arrowdown")game.challengeSelection=(game.challengeSelection+(key==="arrowdown"?1:2))%3;
  if(key==="enter")startWorldChallenge(game.challengeSelection);
  return true;
}
function drawChallengeSetup(ctx) {
  const i=game.challengeSelection;
  drawOverlay(ctx,"Combat challenges",[CHALLENGE_TYPES[i],
    ["Three bosses · UTC daily seed","All eight bosses · escalating difficulty","Three bosses · fixed swift / standard / force loadout"][i],
    "Best: "+(game.worldProgress.challenges?.[i]||0)+" wins","↑↓ select · Enter start · Esc title"],"#f0abfc");
}
function worldReputation(progress,npc) {
  let trust=0;
  for(const id of progress.completed)if(WORLD_CHAPTERS[id].npc===npc&&progress.choices[id]===0)trust++;
  return trust;
}
function worldJournalEntries(progress,query="",filter=0) {
  const q=query.trim().toLowerCase();
  return WORLD_CHAPTERS.filter(c=>{
    const done=progress.completed.includes(c.id),active=worldChapterUnlocked(progress,c.id)&&!done;
    return (!filter||(filter===1?active:done))&&(!q||[c.name,c.text,WORLD_REGIONS[c.region].name,SANCTUARY_NPCS[c.npc].name].join(" ").toLowerCase().includes(q));
  });
}
function journalMenuKey(key) {
  if(game.mode!=="world-journal")return false;
  if(key==="f"){
    const query=window.prompt("Search chapters, regions or NPCs",game.journalQuery||"");
    if(query!==null){game.journalQuery=query;game.journalPage=0;}return true;
  }
  if(key==="g"){game.journalFilter=((game.journalFilter||0)+1)%3;game.journalPage=0;return true;}
  if(key==="arrowleft"||key==="arrowright"){
    const count=worldJournalEntries(game.worldProgress,game.journalQuery,game.journalFilter).length;
    const pages=Math.max(1,Math.ceil(count/12));
    game.journalPage=((game.journalPage||0)+(key==="arrowright"?1:pages-1))%pages;return true;
  }
  return false;
}
