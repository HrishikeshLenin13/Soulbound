// War mastery adds optional techniques to existing forms without replacing them.
const WAR_TECHNIQUES={
  "eclipse-fang":["Night echo","A finisher echoes into one nearby foe.","Silent edge","Finishers restore 4 spirit."],
  "crimson-sovereign":["Blood debt","A finisher restores 3 health.","Red bastion","A finisher grants a brief 8-point barrier."],
  stormbreaker:["Forked current","A finisher arcs to two nearby foes.","Static reserve","A finisher restores 6 spirit."],
  "frostbound-oath":["Rime fracture","Finishers slow nearby enemies.","Winter ward","A finisher grants a brief 10-point barrier."],
  "celestial-verdict":["Daybreak ray","A finisher strikes one distant foe.","Halo reserve","A finisher restores 5 spirit and 2 health."],
  "void-requiem":["Gravity debt","A finisher draws nearby non-boss enemies inward.","Hollow edge","A finisher deals bonus damage to its target."]
};
function createWarMastery() {
  return Object.fromEntries(AWAKENING_PATHS.map(p=>[p.id,{finishers:0,charged:0,branch:null}]));
}
function decodeWarMastery(raw) {
  const result=createWarMastery();
  for(const id of Object.keys(result)){
    result[id].finishers=warInt(raw?.[id]?.finishers,999);
    result[id].charged=warInt(raw?.[id]?.charged,999);
    if(result[id].finishers>=3&&[0,1].includes(raw?.[id]?.branch))result[id].branch=raw[id].branch;
  }
  return result;
}
function selectWarBranch(w,id,branch) {
  const m=w.mastery[id];if(!m||m.finishers<3||![0,1].includes(branch))return false;
  m.branch=branch;return true;
}
function warTechniqueOnHit(attack,target,player,world) {
  const r=game.worldRun,id=player.awakening?.id,m=game.spirit.mastery[id];
  if(r?.kind!=="war"||attack.angle===undefined||attack.warRecorded)return;
  attack.warRecorded=true;
  if(r.endgame&&attack.finisher)r.endgame.finishers++;
  if(!m)return;
  if(attack.charged)m.charged=Math.min(999,m.charged+1);
  if(attack.finisher){m.finishers=Math.min(999,m.finishers+1);}
  if(!attack.finisher||!player.awakening.form||m.branch===null||r.techCooldown>0)return;
  r.techCooldown=1.2;
  const a=player.awakening;
  function secondary(e,damage){if(e?.alive)resolveHit({damage,hitIds:new Set(),awakeningSecondary:true},e,player,world);}
  function nearby(radius,limit){
    return world.enemies.filter(e=>e.alive&&e!==target&&Math.hypot(e.x-target.x,e.y-target.y)<radius).slice(0,limit);
  }
  const branch=m.branch;
  if(id==="eclipse-fang"){
    if(!branch)secondary(nearby(95,1)[0],10);else player.gainEnergy(4);
  }else if(id==="crimson-sovereign"){
    if(!branch)player.health=Math.min(player.maxHealth,player.health+3);
    else {a.barrier=Math.max(a.barrier,8);a.barrierTime=2;}
  }else if(id==="stormbreaker"){
    if(!branch)nearby(110,2).forEach(e=>secondary(e,8));else player.gainEnergy(6);
  }else if(id==="frostbound-oath"){
    if(!branch)for(const e of nearby(95,3)){if(e.type!=="boss"){e.slowTimer=1.2;e.slowFactor=.2;}}
    else {a.barrier=Math.max(a.barrier,10);a.barrierTime=2;}
  }else if(id==="celestial-verdict"){
    if(!branch)secondary(nearby(220,1)[0],12);
    else {player.gainEnergy(5);player.health=Math.min(player.maxHealth,player.health+2);}
  }else if(id==="void-requiem"){
    if(!branch)for(const e of nearby(100,3)){
      if(e.type==="boss")continue;
      const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;
      e.x=Math.max(e.radius,Math.min(GAME_WIDTH-e.radius,e.x+dx/d*18));
      e.y=Math.max(e.radius,Math.min(GAME_HEIGHT-e.radius,e.y+dy/d*18));
    }else secondary(target,Math.round(8+Math.max(0,player.maxHealth-player.health)*.1));
  }
}
function warUltimateDuration(player,duration) {
  const r=game.worldRun,m=game.spirit.mastery[player.awakening?.id];
  return r?.kind==="war"&&m?.charged>=3&&m.branch!==null?duration+(m.branch===1?1.5:-.75):duration;
}
function warUltimatePower(player) {
  const r=game.worldRun,m=game.spirit.mastery[player.awakening?.id];
  return r?.kind==="war"&&m?.charged>=3&&m.branch===0?1.08:1;
}
function spiritMasteryKey(key) {
  if(game.mode==="spirit-war"&&key==="t"){
    game.mode="spirit-mastery";game.warPath=0;game.warBranch=0;return true;
  }
  if(game.mode!=="spirit-mastery")return false;
  if(key==="escape"){game.mode="spirit-war";return true;}
  if(key==="arrowup"||key==="arrowdown")game.warPath=(game.warPath+(key==="arrowdown"?1:5))%6;
  if(key==="arrowleft"||key==="arrowright")game.warBranch=1-game.warBranch;
  if(key==="e"){selectAwakening(AWAKENING_PATHS[game.warPath].id);game.warNotice="Sword equipped";}
  if(key==="enter"){
    const id=AWAKENING_PATHS[game.warPath].id;
    if(selectWarBranch(game.spirit,id,game.warBranch))saveSpiritWar(game.spirit);
  }
  return true;
}
function drawSpiritMastery(ctx) {
  const p=AWAKENING_PATHS[game.warPath],m=game.spirit.mastery[p.id],t=WAR_TECHNIQUES[p.id];
  ctx.save();ctx.fillStyle="#100d20";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#e7c6ff";ctx.font="bold 27px Trebuchet MS, sans-serif";ctx.fillText("Weapon mastery · war arts",70,63);
  ctx.font="18px Trebuchet MS, sans-serif";ctx.fillStyle=p.color;ctx.fillText(p.name,70,115);
  ctx.fillStyle="#b8a8cf";ctx.fillText("Finishers "+m.finishers+"/3 · Charged hits "+m.charged+"/3",70,148);
  for(let i=0;i<2;i++){
    ctx.fillStyle=game.warBranch===i?"#67e8f9":"#b8a8cf";
    ctx.fillText((game.warBranch===i?"▸ ":"  ")+t[i*2]+(m.branch===i?" · equipped":""),90,205+i*85);
    ctx.fillText(t[i*2+1],110,232+i*85,770);
  }
  ctx.fillStyle="#b8a8cf";ctx.fillText("Three finishers unlock a branch. Three charged hits unlock its ultimate timing tradeoff.",70,408,810);
  ctx.fillText("↑↓ weapon · ←→ branch · Enter select art · E equip sword · Esc",70,482);ctx.restore();
}
