const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const g=createGame(42),{run}=g;
assert.equal(run(`(() => {
  const p=emptyWorldProgress();
  if(WORLD_REGIONS.length!==8||WORLD_CHAPTERS.length!==12||WORLD_RIVALS.length!==8)return false;
  if(worldChapterUnlocked(p,1)||worldRegionUnlocked(p,7))return false;
  for(let i=0;i<12;i++){
    if(!worldChapterUnlocked(p,i)||!completeWorldChapter(p,i,i%2)||completeWorldChapter(p,i,0))return false;
  }
  const seen=new Set([0]);for(let i=0;i<8;i++)for(const n of WORLD_REGIONS[i].links){
    if(!WORLD_REGIONS[n].links.includes(i))return false;
  }
  for(let k=0;k<8;k++)for(const i of seen)for(const n of WORLD_REGIONS[i].links)seen.add(n);
  return seen.size===8&&decodeWorldProgress(JSON.stringify(p)).completed.length===12;
})()`),true);
assert.equal(run(`(() => {
  for(let seed=0;seed<200;seed++){
    const b=createWorldBracket(seed,2),copy=createWorldBracket(seed,2);
    if(JSON.stringify(b)!==JSON.stringify(copy))return false;
    for(let round=0;round<3;round++){
      const opponent=worldTournamentOpponent(b);
      if(!Number.isInteger(opponent)||opponent<0||opponent>7||!advanceWorldBracket(b,true))return false;
    }
    if(b.wins!==3||worldTournamentOpponent(b)!==null||advanceWorldBracket(b,true))return false;
  }
  return true;
})()`),true);
assert.equal(run(`(() => {
  const p=emptyWorldProgress();
  saveWorldProgress(p);
  completeWorldChapter(p,0,1);saveWorldProgress(p);
  localStorage.setItem(WORLD_SAVE_KEY,"{broken");
  return readWorldProgress().completed.length===0;
})()`),true);
assert.equal(run(`(() => {
  startWorldChapter(0,1);
  if(game.runType!=="world"||game.enemies.length<1)return false;
  const r=game.worldRun;
  if(!r||startWorldChapter(11,0))return false;
  game.player.x=160;game.player.y=270;
  if(!interactWorldSeal()||interactWorldSeal())return false;
  for(let wave=1;wave<=3;wave++){
    for(const e of game.enemies){
      e.spawnDelay=0;
      if(e instanceof WorldRival){
        e.takeHit(99999,0,0,{charged:true});
        if(e.phase!==2)return false;
        e.phaseBreak=0;e.takeHit(99999,0,0,{charged:true});
        if(e.phase!==3)return false;
        e.phaseBreak=0;e.takeHit(99999,0,0,{charged:true});
      }else e.takeHit(99999);
    }
    game.enemies=[];game.bannerTime=0;game.intermission=0;
    updateWorldEncounter();
    if(wave<3)beginWorldWave(wave+1);
  }
  return game.mode==="victory"&&game.worldProgress.completed.includes(0);
})()`),true);
assert.equal(run(`(() => {
  for(let i=0;i<8;i++){
    const e=new WorldRival(i,400,200);
    e.spawnDelay=0;e.state="recover";
    for(let j=0;j<3;j++)e.takeHit(1,0,0,{angle:0});
    if(!e.guardTime)return false;
    const hp=e.health;e.takeHit(10,0,0,{charged:true});
    if(e.health!==hp-10)return false;
  }
  return true;
})()`),true);
g.key("t");g.key("j");assert.equal(run("game.mode"),"world-map");
g.key("y");assert.equal(run("game.mode"),"world-journal");g.key("Escape");
g.key("Enter");assert.equal(run("game.mode"),"world-story");
console.log("World topology, saves, chapters, 200 seeded brackets and eight rival policies passed.");
