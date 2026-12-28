// Campaign and tournament runs reuse the normal fixed-step combat loop.
function worldChapterAt(progress,region) {
  const available=WORLD_CHAPTERS.filter(c=>c.region===region&&worldChapterUnlocked(progress,c.id));
  return available.find(c=>!progress.completed.includes(c.id))||available[available.length-1]||null;
}
function worldSeed(region,chapter=0) { return (0x51a7+region*7919+chapter*104729)>>>0; }
function createWorldBracket(seed,difficulty) {
  const random=createSeededRandom(seed),rivals=WORLD_RIVALS.map((_,i)=>i);
  for(let i=rivals.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[rivals[i],rivals[j]]=[rivals[j],rivals[i]];}
  return {seed:seed>>>0,difficulty,round:0,rounds:[{slots:[-1,...rivals.slice(0,7)],winners:[]}],wins:0};
}
function advanceWorldBracket(bracket,won) {
  if(bracket.round>=3||!won)return false;
  const round=bracket.rounds[bracket.round];
  if(!round.slots.includes(-1))return false;
  const random=createSeededRandom(bracket.seed^Math.imul(bracket.round+1,0x9e3779b9));
  for(let i=0;i<round.slots.length;i+=2){
    const a=round.slots[i],b=round.slots[i+1];
    round.winners.push(a===-1||b===-1?-1:random()<.5?a:b);
  }
  bracket.round++;bracket.wins++;
  if(bracket.round<3)bracket.rounds.push({slots:round.winners.slice(),winners:[]});
  return true;
}
function worldTournamentOpponent(bracket) {
  if(bracket.round>=3)return null;
  const slots=bracket.rounds[bracket.round].slots,i=slots.indexOf(-1);
  return i<0?null:slots[i%2?i-1:i+1];
}
function startWorldChapter(id,choice=0) {
  if(!worldChapterUnlocked(game.worldProgress,id)||![0,1].includes(choice))return false;
  if(game.worldProgress.completed.includes(id))choice=game.worldProgress.choices[id]??choice;
  const chapter=WORLD_CHAPTERS[id];
  discoverWorldRegion(game.worldProgress,chapter.region);saveWorldProgress(game.worldProgress);
  game.worldRun={kind:"campaign",chapter:id,region:chapter.region,choice,seed:worldSeed(chapter.region,id),
    seals:[],objectives:{patrol:0,rival:0},hazard:null,hazardTimer:3,finished:false};
  game.runType="world";resetRun(game.worldRun.seed);return true;
}
function startWorldTournament(seed,difficulty=1) {
  difficulty=Math.max(0,Math.min(2,Math.floor(difficulty)||0));
  const bracket=createWorldBracket(seed,difficulty);
  game.worldRun={kind:"tournament",region:0,seed:seed>>>0,bracket,finished:false,hazard:null,hazardTimer:4,seals:[]};
  game.runType="world";resetRun(game.worldRun.seed);return true;
}
function startWorldPractice(index,difficulty=1) {
  if(!WORLD_RIVALS[index]||!game.worldProgress.rivalWins[index])return false;
  game.worldRun={kind:"practice",region:index,seed:worldSeed(index),rival:index,
    difficulty:Math.max(0,Math.min(2,Math.floor(difficulty)||0)),finished:false,seals:[],hazard:null,hazardTimer:4};
  game.runType="world";resetRun(game.worldRun.seed);return true;
}
function beginWorldWave(wave) {
  const r=game.worldRun;if(!r)return;
  if(r.kind==="war"){beginSpiritWave(wave);return;}
  game.wave=wave;game.realmIndex=-1;game.intermission=0;r.hazard=null;r.hazardTimer=3;
  if(r.kind!=="campaign"||wave===3){
    r.conduits=[];
    const rival=r.kind==="campaign"?WORLD_CHAPTERS[r.chapter].rival:
      r.kind==="challenge"?r.sequence[r.round]:
      ["practice","raid"].includes(r.kind)?r.rival:worldTournamentOpponent(r.bracket);
    if(rival===null||rival===undefined){finishWorldRun(true);return;}
    if(r.kind==="challenge")r.region=rival;
    const difficulty=r.kind==="tournament"?r.bracket.difficulty:r.difficulty||0;
    const priorChoice=r.kind==="campaign"&&r.chapter>0 ? game.worldProgress.choices[r.chapter-1]||0 : 0;
    const scale=1+difficulty*.2+(r.kind==="practice"?Math.min(.2,(game.worldProgress.rivalWins[rival]||0)*.04):0)+(r.kind==="campaign"?Math.floor(r.chapter/3)*.12+r.choice*.08+priorChoice*.04:r.bracket?.round*.1||0);
    const boss=r.kind==="raid"?new RaidBoss(rival,480,110,scale*1.15):new WorldRival(rival,480,110,scale);
    // Non-campaign modes start at level eight with a fully evolved blade.
    if(r.kind!=="campaign"&&r.kind!=="raid")boss.maxHealth=boss.health=Math.round(boss.health*3.2);
    game.enemies=[boss];
    game.bossActive=true;game.bannerText=WORLD_RIVALS[rival].name;game.bannerTime=2;
    return;
  }
  const pool=WORLD_REGIONS[r.region].enemies;
  const count=3+wave+Math.min(3,Math.floor(r.chapter/3));
  game.enemies=[];
  for(let i=0;i<count;i++){
    const type=pool[Math.floor(encounterRandom()*pool.length)];
    const side=i%4,along=70+encounterRandom()*400;
    const x=side===0?38:side===1?922:Math.min(890,along*1.8);
    const y=side===2?38:side===3?502:Math.min(480,along);
    const enemy=createRealmEnemy(type,x,y,1+Math.floor(r.chapter/3));
    enemy.formationSlot=(i+wave)%count;enemy.formationCount=count;game.enemies.push(enemy);
  }
  r.conduits=createWorldConduits(wave);
  game.bossActive=false;game.bannerText=WORLD_REGIONS[r.region].name+" · Patrol "+wave;game.bannerTime=1.5;
}
function updateWorldHazard(dt) {
  const r=game.worldRun;if(r)r.weatherTime=((r.weatherTime||0)+dt)%600;
  if(!r||!((r.kind==="campaign"&&!game.bossActive)||(r.kind==="raid"&&r.modifier)))return;
  r.hazardTimer-=dt;
  if(r.hazardTimer<=0&&!r.hazard){
    const x=80+encounterRandom()*800,y=100+encounterRandom()*360;
    if(r.kind==="campaign"&&Math.hypot(x-480,y-270)<90){r.hazardTimer=.5;return;}
    r.hazard={x,y,radius:42,timer:1.2,active:false,hit:false};
  }
  const h=r.hazard;if(!h)return;
  h.timer-=dt;
  if(h.timer<=0&&!h.active){h.active=true;h.timer=.5;}
  const p=game.player;
  if(h.active&&!h.hit&&!(r.kind==="campaign"&&Math.hypot(p.x-480,p.y-270)<30)&&
    Math.hypot(p.x-h.x,p.y-h.y)<h.radius+p.radius){
    h.hit=true;
    const kind=WORLD_REGIONS[r.region].hazard;
    if(kind==="spores")p.health=Math.min(p.maxHealth,p.health+10);
    else if(kind==="stars")p.gainEnergy(12);
    else if(p.takeDamage(12,kind,{x:h.x,y:h.y})){
      if(kind==="frost")p.slowTimer=1;
      if(kind==="rift")p.x=Math.max(p.radius,Math.min(GAME_WIDTH-p.radius,p.x+(p.x<h.x?-30:30)));
    }
  }
  if(h.active&&h.timer<=0){r.hazard=null;r.hazardTimer=4.5;}
}
function worldSealPoints() {return [{x:160,y:270},{x:480,y:420},{x:800,y:270}];}
function interactWorldSeal() {
  const r=game.worldRun;if(!r||r.kind!=="campaign"||r.seals.length>=3)return false;
  game.worldProgress.regionSecrets||=[];
  const point=worldSealPoints()[r.seals.length];
  if(Math.hypot(game.player.x-point.x,game.player.y-point.y)>32)return false;
  r.seals.push(r.seals.length);game.player.gainEnergy(8);
  game.bannerText="Echo seal "+r.seals.length+"/3";game.bannerTime=1;
  if(r.seals.length===3&&!game.worldProgress.secrets.includes(r.chapter)){
    game.worldProgress.secrets.push(r.chapter);saveWorldProgress(game.worldProgress);
  }
  if(r.seals.length===3&&!game.worldProgress.regionSecrets.includes(r.region)){
    game.worldProgress.regionSecrets.push(r.region);game.player.gainEnergy(12);
    game.bannerText="Region seals recorded";saveWorldProgress(game.worldProgress);
  }
  return true;
}
function recordWorldObjective(run,event,wave) {
  if(run.kind!=="campaign"||!["patrol","rival"].includes(event))return false;
  if(event==="patrol"&&![1,2].includes(wave)||event==="rival"&&wave!==3)return false;
  run.objectives||={patrol:0,rival:0};run.objectiveWaves||=[];
  if(run.objectiveWaves.includes(wave))return false;
  run.objectiveWaves.push(wave);run.objectives[event]++;return true;
}
function updateWorldEncounter() {
  if(game.worldRun?.kind==="war"){updateSpiritEncounter();return;}
  const r=game.worldRun;if(!r||r.finished)return;
  if(game.player.health<=0){finishWorldRun(false);return;}
  if(game.enemies.length||game.intermission>0||game.bannerTime>.2)return;
  if(r.kind==="campaign")recordWorldObjective(r,game.wave===3?"rival":"patrol",game.wave);
  if(r.kind==="campaign"&&game.wave<3){
    game.score+=150*game.wave;game.player.health=Math.min(game.player.maxHealth,game.player.health+12);
    game.player.gainEnergy(10);
    if(r.choice===0&&game.wave===2)game.player.gainEnergy(12);
    game.intermission=1.2;game.bannerText="Passage secured";game.bannerTime=1;
    return;
  }
  if(r.kind==="challenge"){
    r.round++;
    if(r.round<r.sequence.length){
      game.player.health=Math.min(game.player.maxHealth,game.player.health+18);game.player.gainEnergy(20);
      game.intermission=1.5;game.bannerText="Challenge round cleared";game.bannerTime=1.3;return;
    }
  }
  if(r.kind==="tournament"){
    const defeated=worldTournamentOpponent(r.bracket);
    if(defeated!==null)game.worldProgress.rivalWins[defeated]=Math.min(100,(game.worldProgress.rivalWins[defeated]||0)+1);
    saveWorldProgress(game.worldProgress);
    advanceWorldBracket(r.bracket,true);
    if(r.bracket.round<3){
      game.player.health=Math.min(game.player.maxHealth,game.player.health+25);game.player.gainEnergy(25);
      game.intermission=1.5;game.bannerText="Round won";game.bannerTime=1.3;return;
    }
  }
  finishWorldRun(true);
}
function finishWorldRun(won) {
  const r=game.worldRun;if(!r||r.finished)return;
  r.finished=true;r.won=won;
  persistHighScore();
  const p=game.worldProgress;
  if(r.kind==="war"){
    resolveWarMission(game.spirit,r.faction,r.mission,won);
    if(won)playWarCue("victory");
    recordWarEndgame(game.spirit,r,won,game.score);
    recordWarRun(game.spirit,r,won,game.player);
    if(won&&r.story)completeWarStory(game.spirit,r.story.id,r.story.choice);
    saveSpiritWar(game.spirit);
    saveAwakeningMastery(game.mastery);game.mode=won?"victory":"gameover";return;
  }
  if(r.kind==="campaign"&&won){
    const rival=WORLD_CHAPTERS[r.chapter].rival;
    p.rivalWins[rival]=Math.min(100,(p.rivalWins[rival]||0)+1);
    const fresh=completeWorldChapter(p,r.chapter,r.choice);
    if(fresh&&r.chapter===5){recordFeat(game.profile,"world-walker");saveProfile(game.profile);}
    if(fresh&&p.completed.length===WORLD_CHAPTERS.length){
      recordFeat(game.profile,"echo-crown");saveProfile(game.profile);
    }
  }
  if(r.kind==="tournament"){
    p.tournaments.push({seed:r.seed,difficulty:r.bracket.difficulty,wins:r.bracket.wins});
    p.tournaments=p.tournaments.slice(-30);
  }
  if(r.kind==="challenge"){
    p.challenges||={};p.challenges[r.challengeType]=Math.max(p.challenges[r.challengeType]||0,r.round);
    if(won&&recordFeat(game.profile,"challenge-clear"))saveProfile(game.profile);
  }
  if(r.kind==="raid"&&won){
    const key=r.practice?"raidPractice":"raids";
    p[key]||={};p[key][r.rival]=Math.max(p[key][r.rival]||0,r.difficulty+1);
    if(!r.practice&&r.difficulty===2&&recordFeat(game.profile,"master-raider"))saveProfile(game.profile);
  }
  if(r.kind==="practice"&&won)p.records[r.rival]=Math.max(p.records[r.rival]||0,r.difficulty+1);
  saveWorldProgress(p);saveAwakeningMastery(game.mastery);
  if(!won)endAwakening(game.player);
  game.mode=won?"victory":"gameover";
}
function retryWorldRun() {
  const r=game.worldRun;if(!r)return;
  if(r.kind==="campaign")startWorldChapter(r.chapter,r.choice);
  else if(r.kind==="tournament")startWorldTournament(r.seed,r.bracket.difficulty);
  else if(r.kind==="challenge")startWorldChallenge(r.challengeType,r.seed);
  else if(r.kind==="raid")startWorldRaid(r.rival,r.difficulty,r.modifier,r.practice);
  else startWorldPractice(r.rival,r.difficulty);
}
