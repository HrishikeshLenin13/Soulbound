// World Beyond expands the arena modes without changing their saved data.
const WORLD_REGIONS = [
  {id:"verdant",name:"Verdant Reach",base:"#163126",edge:"#091710",ink:"#8bd5a1",motif:"leaf",links:[1,3],enemies:["thorn","wisp","mender"],hazard:"spores"},
  {id:"cinder",name:"Cinder March",base:"#38221d",edge:"#180e0c",ink:"#f5a26b",motif:"stone",links:[0,2],enemies:["bulwark","cinder","caller"],hazard:"embers"},
  {id:"rime",name:"Rime Observatory",base:"#183042",edge:"#0b1722",ink:"#a5e8ff",motif:"ice",links:[1,4],enemies:["frostguard","iceeye","wisp"],hazard:"frost"},
  {id:"rift",name:"Riftwater Coast",base:"#301c32",edge:"#180e21",ink:"#ff90c0",motif:"rift",links:[0,4,5],enemies:["shadeblade","riftcaller","sniper"],hazard:"rift"},
  {id:"astral",name:"Astral Archive",base:"#25213c",edge:"#100e20",ink:"#c7b1ff",motif:"star",links:[2,3,6],enemies:["seraph","oracle","elite"],hazard:"stars"},
  {id:"dawn",name:"Dawn Bastion",base:"#382d24",edge:"#1c1510",ink:"#ffe09c",motif:"stone",links:[3,6,7],enemies:["bulwark","seraph","sniper"],hazard:"embers"},
  {id:"hollow",name:"Hollow Meridian",base:"#1b2635",edge:"#0b101d",ink:"#88c9f7",motif:"rift",links:[4,5,7],enemies:["riftcaller","iceeye","shadeblade"],hazard:"rift"},
  {id:"crown",name:"Crown of Echoes",base:"#30213e",edge:"#140c20",ink:"#e9b8ff",motif:"star",links:[5,6],enemies:["oracle","elite","seraph"],hazard:"stars"},
];
const WORLD_RIVALS = [
  {name:"Aster of the Roots",color:"#8bd5a1",speed:72,range:72,patterns:["slash","ring"],health:460},
  {name:"Vey Cinderhand",color:"#ff9566",speed:66,range:85,patterns:["fan","slash"],health:500},
  {name:"Mira Glasswinter",color:"#9be6ff",speed:58,range:210,patterns:["fan","ring"],health:520},
  {name:"Kestrel Tideblade",color:"#ff85b1",speed:105,range:90,patterns:["dash","slash"],health:490},
  {name:"Orin Archivist",color:"#baa7ff",speed:62,range:240,patterns:["cross","fan"],health:560},
  {name:"Sable Dawnkeeper",color:"#ffe29a",speed:80,range:95,patterns:["ring","dash"],health:590},
  {name:"Nyx Meridian",color:"#81baff",speed:100,range:115,patterns:["cross","dash"],health:620},
  {name:"Iris of Echoes",color:"#e9b8ff",speed:85,range:150,patterns:["fan","ring","cross","dash"],health:700},
];
// Each chapter has an NPC, an encounter location and a consequential choice.
const WORLD_CHAPTERS = [
  ["Roots of Silence",0,0,"The forest remembers a blade that never returned.","Shelter the grove","Follow the blade"],
  ["A Debt in Ash",1,1,"A merchant paid the Cinder Court in stolen spirit.","Protect the caravan","Seize the spirit"],
  ["The Frozen Lens",2,2,"The archive's lens shows a future trapped in ice.","Preserve the lens","Break the seal"],
  ["Where Tides Divide",3,3,"Two voices answer from beneath the riftwater.","Rescue the voice","Trace the rift"],
  ["Ink of the Stars",4,4,"The archivist found your name in an unwritten page.","Save the record","Burn the record"],
  ["The Last Bastion",5,5,"The gates open only for a blade willing to listen.","Guard the gates","Challenge the keeper"],
  ["The Hollow Line",6,6,"A second route leads behind the broken horizon.","Mark the route","Take the shortcut"],
  ["Crown of Echoes",7,7,"The crown asks which memories deserve to survive.","Keep the memories","Free the echoes"],
  ["Return to the Grove",0,0,"The grove has grown around an unfamiliar seal.","Shield the roots","Open the seal"],
  ["Ashes of the Lens",2,2,"The lens reveals the court's hidden bargain.","Publish the truth","Trade the truth"],
  ["A Coast Reclaimed",3,3,"The rift tide now carries the names of the missing.","Follow the names","Seal the tide"],
  ["The Final Echo",7,7,"The crown offers a world made in your image.","Restore the passage","Leave it open"],
].map(([name,region,rival,text,mercy,resolve],id)=>({id,name,region,rival,text,choices:[mercy,resolve],npc:id%SANCTUARY_NPCS.length}));
function worldChapterUnlocked(progress,id) {
  return Number.isInteger(id)&&id>=0&&id<WORLD_CHAPTERS.length&&(id===0||progress.completed.includes(id-1));
}
function worldRegionUnlocked(progress,id) {
  return WORLD_CHAPTERS.some(c=>c.region===id&&worldChapterUnlocked(progress,c.id));
}

// Validate authored content before shipping or extending the world.
function validateWorldData(regions=WORLD_REGIONS,chapters=WORLD_CHAPTERS,rivals=WORLD_RIVALS) {
  const errors=[],ids=new Set();
  regions.forEach((r,i)=>{
    if(ids.has(r.id))errors.push("Duplicate region: "+r.id);
    ids.add(r.id);
    for(const link of r.links)if(!Number.isInteger(link)||!regions[link]||link===i||!regions[link].links.includes(i))
      errors.push("Invalid link "+i+" → "+link);
    for(const enemy of r.enemies)if(!VARIANTS[enemy])errors.push("Unknown enemy: "+enemy);
  });
  const reached=new Set([0]),queue=[0];
  for(let i=0;i<queue.length;i++)for(const next of regions[queue[i]]?.links||[])
    if(regions[next]&&!reached.has(next)){reached.add(next);queue.push(next);}
  if(reached.size!==regions.length)errors.push("Disconnected regions");
  chapters.forEach((c,i)=>{
    if(c.id!==i||!regions[c.region]||!rivals[c.rival]||!SANCTUARY_NPCS[c.npc]||c.choices.length!==2)
      errors.push("Invalid chapter: "+i);
  });
  return errors;
}
