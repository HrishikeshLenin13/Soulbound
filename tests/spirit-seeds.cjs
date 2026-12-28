// This is a policy simulation, not a human combat playtest.
const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run}=createGame();
const count=Number(process.argv[2]||2000);
const simulate=run(`(seed=>{
  const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==="object"?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
  const w=createSpiritWar(seed),random=warRandom(seed);
  for(let turn=0;turn<12;turn++){
    const faction=Math.floor(random()*4),missions=warMissions(w,faction);
    if(!missions.length)return "no mission";
    const mission=missions[Math.floor(random()*missions.length)];
    if(!resolveWarMission(w,faction,mission,random()>.15))return "invalid mission";
    if(!WAR_FACTIONS.every((f,i)=>w.owners[f.home]===i))return "lost capital";
    if(w.reputation.some(v=>v < -20||v>40)||w.marks.some(v=>v<0))return "invalid economy";
    const id=w.story.choices.length;
    if(id<12&&random()>.5)completeWarStory(w,id,random()<.5?0:1);
    if(turn%3===0)negotiateWarTruce(w,faction,(faction+1)%4);
    const restored=decodeSpiritWar(JSON.stringify(w));
    if(!restored||JSON.stringify(canonical(restored))!==JSON.stringify(canonical(w)))return "round-trip";
  }
  return JSON.stringify(w);
})`);
for(let seed=0;seed<count;seed++){
  const a=simulate(seed),b=simulate(seed);
  assert.equal(a,b,"nondeterministic seed "+seed);
  assert.ok(a.startsWith("{"),"seed "+seed+": "+a);
}
console.log("Validated "+count+" seeded war policies, 12 turns each, with deterministic replay and save round trips.");
