// The war advances in turns after a mission, never while the player is idle.
const WAR_FACTIONS = [
  {id:"celestial",name:"The Celestial Order",short:"Order",color:"#ffe3a2",home:2,
    doctrine:"Guard capture points and punish committed attacks.",reward:"Dawn marks",ally:2},
  {id:"crimson",name:"The Crimson Legion",short:"Legion",color:"#ff727e",home:1,
    doctrine:"Press forward with heavy, coordinated assaults.",reward:"Ember marks",ally:3},
  {id:"eclipse",name:"The Eclipse Covenant",short:"Covenant",color:"#b9a1ff",home:0,
    doctrine:"Disrupt supply routes with fast flanking strikes.",reward:"Shade marks",ally:0},
  {id:"void",name:"The Void Dominion",short:"Dominion",color:"#72dcf5",home:4,
    doctrine:"Control space with ranged pressure and area denial.",reward:"Rift marks",ally:1}
];
const WAR_SAVE_KEY="soulbound-spirit-war-v1";
const WAR_BACKUP_KEY=WAR_SAVE_KEY+"-backup";
const WAR_RANKS=["Unknown","Contact","Trusted","Vanguard","Champion"];
function warRandom(seed) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
function warRank(reputation) {
  return [0,3,7,14,24].reduce((rank,min,i)=>reputation>=min?i:rank,0);
}
function warRelation(a,b) {
  if(a===b)return "friendly";
  return WAR_FACTIONS[a]?.ally===b?"allied":"hostile";
}
function createSpiritWar(seed=7042) {
  const owners=[2,1,0,null,3,null,null,null];
  return {version:1,seed:seed>>>0,turn:0,owners,reputation:[0,0,0,0],marks:[0,0,0,0],
    stockpiles:[6,6,6,6],decisions:[],records:{wins:0,losses:0,defenses:0,liberations:0},memory:{},companion:null,supplies:[0,0,0,0],gear:createWarGear(),story:createWarStory(),mastery:createWarMastery(),truces:{},endgame:{},profile:createWarProfile()};
}
function warInt(value,max=1000000) {
  return Number.isInteger(value)?Math.max(0,Math.min(max,value)):0;
}
function decodeSpiritWar(raw) {
  try {
    const data=JSON.parse(raw||"null");
    if(!data||data.version!==1||!Number.isInteger(data.seed)||!Array.isArray(data.owners)||data.owners.length!==8)return null;
    const w=createSpiritWar(data.seed);
    w.turn=warInt(data.turn);
    w.owners=data.owners.map(v=>Number.isInteger(v)&&v>=0&&v<4?v:null);
    // Capitals cannot be captured by the simulation.
    WAR_FACTIONS.forEach((f,i)=>w.owners[f.home]=i);
    for(let i=0;i<4;i++){
      w.reputation[i]=Number.isInteger(data.reputation?.[i])?Math.max(-20,Math.min(40,data.reputation[i])):0;
      w.marks[i]=warInt(data.marks?.[i],9999);
      w.stockpiles[i]=Array.isArray(data.stockpiles)?warInt(data.stockpiles[i],20):6;
    }
    for(const key of Object.keys(w.records))w.records[key]=warInt(data.records?.[key]);
    w.decisions=(Array.isArray(data.decisions)?data.decisions:[]).filter(d=>d&&Number.isInteger(d.turn)&&
      Number.isInteger(d.faction)&&d.faction>=0&&d.faction<4&&Number.isInteger(d.region)&&d.region>=0&&d.region<8&&
      ["defend","liberate","supply"].includes(d.type)).slice(-50);
    for(const key of Object.keys(data.memory||{}))if(/^([0-3])$/.test(key))w.memory[key]=warInt(data.memory[key],100);
    w.profile=decodeWarProfile(data.profile);
    w.endgame=decodeWarEndgame(data.endgame);
    w.truces=decodeWarTruces(data.truces,w.turn);
    w.gear=decodeWarGear(data.gear);w.story=decodeWarStory(data.story);w.mastery=decodeWarMastery(data.mastery);
    for(let i=0;i<4;i++)w.supplies[i]=warInt(data.supplies?.[i],3);
    w.companion=Number.isInteger(data.companion)&&data.companion>=0&&data.companion<4&&w.reputation[data.companion]>=7?data.companion:null;
    return w;
  }catch{return null;}
}
function readSpiritWar(storage=null) {
  try{storage ||= localStorage;return decodeSpiritWar(storage.getItem(WAR_SAVE_KEY))||
    decodeSpiritWar(storage.getItem(WAR_BACKUP_KEY))||createSpiritWar();}catch{return createSpiritWar();}
}
function saveSpiritWar(w,storage=null) {
  try{
    storage ||= localStorage;
    const old=storage.getItem(WAR_SAVE_KEY);
    try{const version=JSON.parse(old||"null")?.version;if(Number.isInteger(version)&&version>1)return false;}catch{}
    if(decodeSpiritWar(old))storage.setItem(WAR_BACKUP_KEY,old);
    storage.setItem(WAR_SAVE_KEY,JSON.stringify(w));return true;
  }catch{return false;}
}
function warNeighbors(region) {return WORLD_REGIONS[region]?.links||[];}
function warIsCapital(region) {return WAR_FACTIONS.some(f=>f.home===region);}
function warMissions(w,faction) {
  if(!WAR_FACTIONS[faction])return [];
  return WORLD_REGIONS.flatMap((region,id)=>{
    const owner=w.owners[id];
    if(owner===faction)return [{region:id,type:"defend",name:"Defend "+region.name}];
    if(!warIsCapital(id)&&(owner===null||(warRelation(faction,owner)==="hostile"&&!warTruceActive(w,faction,owner)))&&warNeighbors(id).some(n=>w.owners[n]===faction))
      return [{region:id,type:owner===null?"liberate":"supply",name:(owner===null?"Liberate ":"Seize supplies · ")+region.name}];
    return [];
  });
}
// Resource pressure and adjacent borders determine contested non-capital regions.
function warRegionYield(region) {return 1+region%3;}
function advanceSpiritWar(w) {
  for(let f=0;f<4;f++){
    let income=0;
    for(let i=0;i<w.owners.length;i++)if(w.owners[i]===f)income+=warRegionYield(i);
    w.stockpiles[f]=Math.min(20,w.stockpiles[f]+income);
  }
  const random=warRandom(w.seed^Math.imul(w.turn+1,0x9e3779b9));
  const events=[];
  const candidates=WORLD_REGIONS.map((_,i)=>i).filter(i=>!warIsCapital(i));
  for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
  for(const region of candidates.slice(0,2)){
    const owner=w.owners[region];
    const rivals=[...new Set(warNeighbors(region).map(n=>w.owners[n]))].filter(f=>f!==null&&f!==owner);
    if(!rivals.length||random()<.35)continue;
    if(owner!==null){const hostile=rivals.filter(f=>warRelation(f,owner)==="hostile"&&!warTruceActive(w,f,owner));rivals.splice(0,rivals.length,...hostile);}
    for(let i=rivals.length-1;i>=0;i--)if(w.stockpiles[rivals[i]]<2)rivals.splice(i,1);
    if(!rivals.length)continue;
    const attacker=rivals[Math.floor(random()*rivals.length)];
    w.stockpiles[attacker]-=2;w.owners[region]=attacker;events.push({region,from:owner,to:attacker});
  }
  w.turn++;w.truces=decodeWarTruces(w.truces,w.turn);return events;
}
function resolveWarMission(w,faction,mission,won) {
  const valid=warMissions(w,faction).some(m=>m.region===mission?.region&&m.type===mission?.type);
  if(!valid)return false;
  if(won){
    w.reputation[faction]=Math.min(40,w.reputation[faction]+4);
    w.marks[faction]=Math.min(9999,w.marks[faction]+3);
    w.memory[faction]=Math.min(100,(w.memory[faction]||0)+1);
    if(mission.type==="supply")w.stockpiles[faction]=Math.min(20,w.stockpiles[faction]+4);
    if(mission.type==="defend")w.records.defenses++;
    else {w.owners[mission.region]=faction;w.records.liberations++;}
    w.records.wins++;w.gear.shards=Math.min(9999,w.gear.shards+2);
    for(let i=0;i<3;i++)w.gear.materials[i]=Math.min(9999,w.gear.materials[i]+1+(i===(mission.type==="defend"?1:mission.type==="liberate"?0:2)?1:0));
    w.decisions.push({turn:w.turn,faction,region:mission.region,type:mission.type});
    w.decisions=w.decisions.slice(-50);
    // Helping one faction affects its established rival.
    for(let i=0;i<4;i++)if(warRelation(faction,i)==="hostile"&&!warTruceActive(w,faction,i))w.reputation[i]=Math.max(-20,w.reputation[i]-1);
  }else{
    w.records.losses++;w.reputation[faction]=Math.max(-20,w.reputation[faction]-1);
  }
  if(w.companion!==null&&w.reputation[w.companion]<7)w.companion=null;
  advanceSpiritWar(w);return true;
}
