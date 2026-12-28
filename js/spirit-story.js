// Each chapter is authored around a faction decision, not a randomly generated plot.
const WAR_STORY=[
  [0,"The Unlit Gate","An Order keeper has barred the gate to refugees carrying unstable light.","Escort the refugees","Secure the gate"],
  [1,"Ash Courier","A Legion courier vanished with orders to abandon a border settlement.","Rescue the courier","Recover the orders"],
  [2,"A Quiet Signal","The Covenant hears a distress call hidden in an enemy signal.","Answer the call","Trace its source"],
  [3,"The Empty Vault","A Dominion vault draws spirit from a settlement that has gone silent.","Free the spirits","Capture the conduit"],
  [0,"Glass Petition","The Order council demands proof that its wards are failing.","Protect the witnesses","Seize the ward records"],
  [1,"Red Standard","A Legion captain offers a truce if her wounded can cross the line.","Honor the truce","Take the standard"],
  [2,"The Borrowed Face","A Covenant scout claims the rival commander is an impostor.","Trust the scout","Challenge the commander"],
  [3,"Pressure Line","A broken rift threatens both sides of a contested road.","Close the rift","Harness its pressure"],
  [0,"The Second Bell","The warning bells ring before the attack arrives.","Evacuate the square","Hold the bell tower"],
  [1,"An Oath in Cinders","A veteran asks the Legion to end a siege without reprisals.","Negotiate passage","Break the siege"],
  [2,"Names in Shadow","The Covenant archive lists living people as casualties.","Restore their names","Expose the archivist"],
  [3,"The Last Confluence","All four banners meet where the spirit currents divide.","Share the currents","Claim the source"]
].map(([faction,name,text,a,b],id)=>({id,faction,name,text,choices:[a,b]}));
function createWarStory(){return {choices:[],ending:null};}
function decodeWarStory(raw) {
  const story=createWarStory();
  for(let i=0;i<WAR_STORY.length;i++){
    if(![0,1].includes(raw?.choices?.[i]))break;
    story.choices.push(raw.choices[i]);
  }
  if(story.choices.length===WAR_STORY.length)story.ending=warStoryEnding(story.choices);
  return story;
}
function warStoryEnding(choices) {
  const claims=choices.filter(c=>c===1).length;
  return claims>=8?"The Crowned Current":claims<=4?"The Open Current":"The Divided Current";
}
function warStoryUnlocked(w,id) {
  return Number.isInteger(id)&&id>=0&&id<WAR_STORY.length&&id<=w.story.choices.length;
}
function completeWarStory(w,id,choice) {
  if(!warStoryUnlocked(w,id)||id!==w.story.choices.length||![0,1].includes(choice))return false;
  w.story.choices.push(choice);
  const faction=WAR_STORY[id].faction;
  if(choice===0){
    const ally=WAR_FACTIONS[faction].ally;
    w.reputation[ally]=Math.min(40,w.reputation[ally]+2);
  }else{
    w.marks[faction]=Math.min(9999,w.marks[faction]+2);
  }
  if(w.story.choices.length===WAR_STORY.length)w.story.ending=warStoryEnding(w.story.choices);
  return true;
}
function warJournalEntries(w,query="") {
  const q=query.trim().toLowerCase();
  return WAR_STORY.filter(c=>[c.name,c.text,WAR_FACTIONS[c.faction].name,...c.choices].join(" ").toLowerCase().includes(q))
    .map(c=>({chapter:c,unlocked:warStoryUnlocked(w,c.id),choice:w.story.choices[c.id]}));
}
function startWarStory(id,choice) {
  const w=game.spirit,c=WAR_STORY[id];
  if(!c||!warStoryUnlocked(w,id)||![0,1].includes(choice))return false;
  if(id<w.story.choices.length)choice=w.story.choices[id];
  const f=c.faction,home=WAR_FACTIONS[f].home;
  return startSpiritMission(f,home,"defend",{id,choice});
}
function spiritStoryKey(key) {
  if(game.mode==="spirit-war"&&key==="b"){
    game.mode="spirit-story";game.warChapter=Math.min(game.spirit.story.choices.length,WAR_STORY.length-1);
    game.warChoice=0;game.warQuery="";return true;
  }
  if(game.mode!=="spirit-story")return false;
  if(key==="escape"){game.mode="spirit-war";return true;}
  const entries=warJournalEntries(game.spirit,game.warQuery);
  const index=entries.findIndex(e=>e.chapter.id===game.warChapter);
  if((key==="arrowleft"||key==="arrowright")&&entries.length){
    const next=(Math.max(0,index)+(key==="arrowright"?1:-1)+entries.length)%entries.length;
    game.warChapter=entries[next].chapter.id;game.warChoice=0;
  }
  if(key==="arrowup"||key==="arrowdown")game.warChoice=1-game.warChoice;
  if(key==="f"){
    const q=window.prompt("Search war journal",game.warQuery||"");
    if(q!==null){game.warQuery=q;const first=warJournalEntries(game.spirit,q)[0];if(first)game.warChapter=first.chapter.id;}
  }
  if(key==="enter"&&entries.some(e=>e.chapter.id===game.warChapter))startWarStory(game.warChapter,game.warChoice);
  return true;
}
function drawSpiritStory(ctx) {
  const w=game.spirit,c=WAR_STORY[game.warChapter],entries=warJournalEntries(w,game.warQuery);
  ctx.save();ctx.fillStyle="#100d20";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#e7c6ff";ctx.font="bold 27px Trebuchet MS, sans-serif";ctx.fillText("War journal",70,62);
  ctx.font="16px Trebuchet MS, sans-serif";ctx.fillStyle="#b8a8cf";
  ctx.fillText(w.story.choices.length+"/"+WAR_STORY.length+" chapters · "+(w.story.ending||"Campaign in progress"),70,95);
  if(c&&entries.some(e=>e.chapter.id===c.id)){
    ctx.fillStyle=WAR_FACTIONS[c.faction].color;ctx.font="bold 23px Trebuchet MS, sans-serif";
    ctx.fillText((c.id+1)+". "+c.name,70,143);
    ctx.font="17px Trebuchet MS, sans-serif";ctx.fillStyle="#d7cbea";ctx.fillText(WAR_FACTIONS[c.faction].name,70,175);
    ctx.fillText(c.text,70,214,805);
    c.choices.forEach((text,i)=>{
      ctx.fillStyle=i===game.warChoice?"#67e8f9":"#b8a8cf";ctx.fillText((i===game.warChoice?"▸ ":"  ")+text,90,275+i*40);
    });
    ctx.fillStyle="#b8a8cf";ctx.fillText(w.story.choices[c.id]!==undefined?"Completed · replay keeps original decision":
      warStoryUnlocked(w,c.id)?"Ready for deployment":"Complete earlier chapters to unlock",70,386);
  }else ctx.fillText("No matching chapters",70,150);
  ctx.fillStyle="#b8a8cf";ctx.fillText("←→ chapters · ↑↓ decision · F search · Enter deploy · Esc back",70,482,810);ctx.restore();
}
