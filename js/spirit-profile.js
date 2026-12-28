// Run records are written once when a war operation ends.
function createWarProfile() {
  return {runs:0,wins:0,dealt:0,received:0,blocked:0,seconds:0,paths:{},factions:[0,0,0,0],recent:[],achievements:[]};
}
function decodeWarProfile(raw) {
  const p=createWarProfile();
  for(const key of ["runs","wins","dealt","received","blocked","seconds"])p[key]=warInt(raw?.[key],1000000000);
  p.wins=Math.min(p.runs,p.wins);
  for(let i=0;i<4;i++)p.factions[i]=warInt(raw?.factions?.[i]);
  for(const path of AWAKENING_PATHS)if(raw?.paths?.[path.id])p.paths[path.id]=warInt(raw.paths[path.id]);
  p.recent=(Array.isArray(raw?.recent)?raw.recent:[]).filter(r=>r&&Number.isInteger(r.faction)&&r.faction>=0&&r.faction<4)
    .slice(-10).map(r=>({faction:r.faction,won:r.won===true,path:AWAKENING_BY_ID[r.path]?r.path:null,
      dealt:warInt(r.dealt),received:warInt(r.received),blocked:warInt(r.blocked),seconds:warInt(r.seconds),kills:warInt(r.kills)}));
  p.achievements=warAchievements(p);return p;
}
function warAchievements(p) {
  return [["first-victory",p.wins>=1],["veteran",p.wins>=10],["shield-bearer",p.blocked>=100],
    ["world-patrol",p.factions.every(n=>n>=1)],["blade-scholar",Object.keys(p.paths).length>=6]]
    .filter(([,ok])=>ok).map(([id])=>id);
}
function createWarMetrics() {return {seconds:0,dealt:0,received:0,blocked:0,kills:0};}
function recordWarDamage(amount,before,after) {
  const m=game.worldRun?.kind==="war"?game.worldRun.metrics:null;
  if(!m)return;
  const lost=Math.max(0,before-after);
  m.received+=lost;m.blocked+=Math.max(0,Math.round(amount)-lost);
}
function recordWarRun(w,r,won,player) {
  if(!r.metrics||r.metricsRecorded)return false;
  r.metricsRecorded=true;
  const p=w.profile,m=r.metrics,path=player.awakening?.id||null;
  const entry={faction:r.faction,won,path,seconds:Math.round(m.seconds),dealt:Math.round(m.dealt),
    received:Math.round(m.received),blocked:Math.round(m.blocked),kills:m.kills};
  p.runs++;if(won)p.wins++;
  for(const k of ["dealt","received","blocked","seconds"])p[k]+=entry[k];
  if(path)p.paths[path]=(p.paths[path]||0)+1;
  p.factions[r.faction]++;
  p.recent.push(entry);p.recent=p.recent.slice(-10);p.achievements=warAchievements(p);
  return true;
}
function spiritProfileKey(key) {
  if(game.mode==="spirit-war"&&key==="h"){game.mode="spirit-profile";game.warRecordIndex=0;return true;}
  if(game.mode!=="spirit-profile")return false;
  if(key==="escape"){game.mode="spirit-war";return true;}
  const n=game.spirit.profile.recent.length;
  if(n&&(key==="arrowleft"||key==="arrowright"))game.warRecordIndex=(game.warRecordIndex+(key==="arrowright"?1:n-1))%n;
  return true;
}
function drawSpiritProfile(ctx) {
  const p=game.spirit.profile,r=p.recent[p.recent.length-1-game.warRecordIndex];
  ctx.save();ctx.fillStyle="#100d20";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#e7c6ff";ctx.font="bold 27px Trebuchet MS, sans-serif";ctx.fillText("War service record",70,63);
  ctx.font="17px Trebuchet MS, sans-serif";ctx.fillStyle="#d7cbea";
  ctx.fillText(p.runs+" deployments · "+p.wins+" victories · "+p.seconds+" seconds",70,110);
  ctx.fillText("Damage dealt "+p.dealt+" · Received "+p.received+" · Mitigated "+p.blocked,70,145);
  ctx.fillStyle="#b8a8cf";ctx.fillText("Achievements · "+(p.achievements.join(" / ")||"None yet"),70,190,810);
  if(r){
    ctx.fillStyle=WAR_FACTIONS[r.faction].color;
    ctx.fillText((r.won?"Victory":"Defeat")+" · "+WAR_FACTIONS[r.faction].short+" · "+(AWAKENING_BY_ID[r.path]?.name||"Original blade"),70,260);
    ctx.fillStyle="#d7cbea";ctx.fillText(r.seconds+"s · "+r.kills+" defeats · "+r.dealt+" damage",70,300);
    ctx.fillText("Received "+r.received+" · Mitigated "+r.blocked,70,335);
  }
  if(p.recent.length>1&&r){
    const previous=p.recent[(p.recent.length-2-game.warRecordIndex+p.recent.length)%p.recent.length];
    ctx.fillStyle="#b8a8cf";ctx.fillText("Compared with another run · "+previous.dealt+" dealt · "+previous.seconds+"s",70,382);
    ctx.fillText("Damage difference "+(r.dealt-previous.dealt>=0?"+":"")+(r.dealt-previous.dealt),70,413);
  }
  ctx.fillStyle="#b8a8cf";ctx.fillText("←→ recent runs · Esc back",70,482);ctx.restore();
}

function drawWarResult(ctx) {
  const r=game.worldRun,m=r.metrics;
  drawOverlay(ctx,r.won?"Operation secured":"Operation ended",
    [WAR_FACTIONS[r.faction].name+" · "+(r.endgame?WAR_ENDGAMES[r.endgame.type].name:r.mission.name),
      Math.round(m.seconds)+"s · "+m.kills+" defeats · "+Math.round(m.dealt)+" damage",
      "Received "+Math.round(m.received)+" · Mitigated "+Math.round(m.blocked),
      r.won?"Faction rewards recorded":"No victory rewards granted","R · retry   T · title"],
    r.won?"#67e8f9":"#fb7185");
}
