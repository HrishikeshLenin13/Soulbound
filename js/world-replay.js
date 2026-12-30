// Replay inputs are indexed by fixed simulation tick. Cosmetic randomness is separate.
const REPLAY_KEY="soulbound-world-replay-v1";
const REPLAY_PREF_KEY=REPLAY_KEY+"-enabled";
const REPLAY_STATS_KEY=REPLAY_KEY+"-stats";
const REPLAY_TICK_LIMIT=36000, REPLAY_BYTE_LIMIT=1500000;
const replayViewerMode=typeof location!=="undefined"&&new URLSearchParams(location.search).has("replay-viewer")&&window.parent!==window;
let replayCapture=null, replayPlayback=null, replayApplying=false;
function replayClone(value) {return JSON.parse(JSON.stringify(value));}
function replayEnabled() {
  try{return localStorage.getItem(REPLAY_PREF_KEY)!=="off";}catch{return false;}
}
function setReplayEnabled(enabled) {
  try{localStorage.setItem(REPLAY_PREF_KEY,enabled?"on":"off");}catch{}
}
let replayCacheRaw=null,replayCache=null;
function readReplay() {
  try {
    const raw=localStorage.getItem(REPLAY_KEY)||"null";
    if(raw===replayCacheRaw)return replayCache;
    const r=JSON.parse(raw);
    replayCacheRaw=raw;
    replayCache=r&&r.version===1&&Number.isInteger(r.seed)&&Array.isArray(r.frames)&&r.frames.length<=REPLAY_TICK_LIMIT&&
      ["classic","adventure","endless","world"].includes(r.config?.runType)&&r.config.mastery&&r.config.profile&&r.config.worldProgress&&r.summary?r:null;
    return replayCache;
  }catch{return null;}
}
function beginReplayCapture(seed) {
  if(game.worldRun?.kind==="war"){replayCapture=null;return seed;}
  replayCapture=null;
  if(replayViewerMode||replayApplying||!replayEnabled()||!["classic","adventure","endless","world"].includes(game.runType))return seed;
  const actual=seed===null?Math.floor(Math.random()*4294967296):Number(seed)>>>0;
  replayCapture={version:1,seed:actual,config:{runType:game.runType,challenge:game.challenge,
    mastery:replayClone(game.mastery),profile:replayClone(game.profile),worldProgress:replayClone(game.worldProgress),
    worldRun:game.worldRun?replayClone(game.worldRun):null},frames:[],commands:[],metrics:{swings:0,landed:0,damage:0,abilities:{}},truncated:false};
  return actual;
}
function replayInputBits() {
  return ["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","g"].reduce((bits,k,i)=>bits|(keys[k]?1<<i:0),0);
}
function restoreReplayInput(bits,move) {
  const names=["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","g"];
  for(let i=0;i<names.length;i++)keys[names[i]]=!!(bits&(1<<i));
  controller.move=move?{x:move[0],y:move[1]}:null;
}
function captureReplayKey(key) {
  if(!replayCapture||replayApplying||replayCapture.truncated||["title","victory","gameover"].includes(game.mode))return;
  if(replayCapture.commands.length<32)replayCapture.commands.push({type:"key",key,x:mouse.x,y:mouse.y,bits:replayInputBits(),move:controller.move?[controller.move.x,controller.move.y]:null});
}
function captureReplayRelease() {
  if(!replayCapture||replayApplying||!mouse.charging||game.mode!=="playing")return;
  if(replayCapture.commands.length<32)replayCapture.commands.push({type:"charge",time:game.player.chargeTime,x:mouse.x,y:mouse.y});
}
function captureReplayTick() {
  const r=replayCapture;if(!r||r.truncated)return;
  if(r.frames.length>=REPLAY_TICK_LIMIT){r.truncated=true;return;}
  const movement=replayInputBits();
  r.frames.push([mouse.x,mouse.y,movement,
    (mouse.down||controller.attack?1:0)|(mouse.charging?2:0),mouse.attackBuffer,r.commands,controller.move?[controller.move.x,controller.move.y]:null]);
  r.commands=[];
}
function recordReplayMetric(name,value=1) {
  if(!replayCapture||replayApplying)return;
  const m=replayCapture.metrics;
  if(name.startsWith("ability:")){
    const key=name.slice(8);m.abilities[key]=(m.abilities[key]||0)+value;
  }else if(Object.hasOwn(m,name)&&typeof m[name]==="number")m[name]+=value;
}
function readReplayStats() {
  try{
    const list=JSON.parse(localStorage.getItem(REPLAY_STATS_KEY)||"[]");
    return Array.isArray(list)?list.slice(-50):[];
  }catch{return [];}
}
function finishReplayCapture(won) {
  const r=replayCapture;replayCapture=null;
  if(!r||!r.frames.length||r.truncated)return false;
  r.summary={won,score:game.score,ticks:r.frames.length,damage:replayClone(game.player.damageBySource),
    metrics:r.metrics,path:r.config.mastery.selected||"original"};
  try {
    const raw=JSON.stringify(r);
    if(new TextEncoder().encode(raw).length>REPLAY_BYTE_LIMIT)return false;
    localStorage.setItem(REPLAY_KEY,raw);
    const stats=readReplayStats();stats.push(r.summary);
    try{localStorage.setItem(REPLAY_STATS_KEY,JSON.stringify(stats.slice(-50)));}catch{}
    return true;
  }catch{return false;}
}
function startReplayPlayback(record) {
  if(!record||record.version!==1||!Array.isArray(record.frames))return false;
  replayApplying=true;
  try {
    const c=record.config;
    game.runType=c.runType;game.challenge=!!c.challenge;
    game.mastery=replayClone(c.mastery);game.profile=replayClone(c.profile);
    game.worldProgress=replayClone(c.worldProgress);game.worldRun=c.worldRun?replayClone(c.worldRun):null;
    resetRun(record.seed);
    replayPlayback={record,tick:0,paused:true,speed:1,done:false};
    return true;
  }finally{replayApplying=false;}
}
function stepReplayPlayback() {
  const p=replayPlayback;if(!p||p.done)return false;
  const frame=p.record.frames[p.tick];
  if(!frame||!Array.isArray(frame)){p.done=true;return false;}
  replayApplying=true;
  try {
    for(const command of frame[5]||[]){
      mouse.x=command.x;mouse.y=command.y;
      if(command.type==="key")restoreReplayInput(command.bits||0,command.move);
      if(command.type==="key")handleKeyDown({key:command.key,repeat:false,preventDefault(){}});
      else if(command.type==="charge"){
        mouse.charging=true;game.player.chargeTime=command.time;releaseChargedStrike();
      }
    }
    if(game.mode!=="playing"){p.done=true;return false;}
    restoreReplayInput(frame[2],frame[6]);
    mouse.x=frame[0];mouse.y=frame[1];mouse.down=!!(frame[3]&1);
    mouse.charging=!!(frame[3]&2);mouse.attackBuffer=frame[4];
    controller.move=frame[6]?{x:frame[6][0],y:frame[6][1]}:null;
    controller.attack=false;
    updatePlaying(1/120);p.tick++;
    if(p.tick>=p.record.frames.length||["victory","gameover"].includes(game.mode))p.done=true;
    return true;
  }finally{replayApplying=false;}
}
// A compact diagnostic hash excludes particles, audio, and visual-only state.
function replayStateHash() {
  const p=game.player;
  const state=[game.mode,game.wave,game.score,p.x,p.y,p.health,p.energy,p.level,p.attackChain,
    p.awakening.form,p.awakening.remaining,game.enemies.map(e=>[e.type,e.x,e.y,e.health,e.phase||0]),
    game.projectiles.map(s=>[s.owner,s.x,s.y,s.life])];
  return checkpointHash(JSON.stringify(state));
}
let replayViewerClock=null,replayViewerSeek=null,replayViewerAccumulator=0,replayViewerReport=0;
function initializeReplayViewer() {
  if(!replayViewerMode||window.parent===window)return;
  window.addEventListener("message",event=>{
    if(event.source!==window.parent||!event.data)return;
    const m=event.data;
    if(m.type==="soulbound-replay-load"){
      startReplayPlayback(m.record);replayViewerClock=null;replayViewerSeek=null;
    }else if(replayPlayback){
      if(m.type==="soulbound-replay-play")replayPlayback.paused=!m.play;
      if(m.type==="soulbound-replay-speed"&&[.5,1,2,4].includes(m.speed))replayPlayback.speed=m.speed;
      if(m.type==="soulbound-replay-seek"&&Number.isInteger(m.tick)){
        const target=Math.max(0,Math.min(replayPlayback.record.frames.length,m.tick));
        const record=replayPlayback.record,speed=replayPlayback.speed;
        startReplayPlayback(record);replayPlayback.speed=speed;replayViewerSeek=target;
      }
    }
  });
  window.parent.postMessage({type:"soulbound-replay-ready"},"*");
}
function updateReplayViewer(timestamp) {
  const p=replayPlayback;
  const elapsed=replayViewerClock===null?0:Math.min(.1,Math.max(0,(timestamp-replayViewerClock)/1000));
  replayViewerClock=timestamp;if(!p)return;
  if(replayViewerSeek!==null){
    let count=0;
    while(p.tick<replayViewerSeek&&!p.done&&count++<600)stepReplayPlayback();
    if(p.tick>=replayViewerSeek||p.done){replayViewerSeek=null;p.paused=true;}
  }else if(!p.paused&&!p.done){
    replayViewerAccumulator+=elapsed*p.speed;
    while(replayViewerAccumulator>=1/120&&!p.done){
      stepReplayPlayback();replayViewerAccumulator-=1/120;
    }
  }else replayViewerAccumulator=0;
  if(p.done)p.paused=true;
  if(timestamp-replayViewerReport>200){
    replayViewerReport=timestamp;
    window.parent.postMessage({type:"soulbound-replay-status",tick:p.tick,total:p.record.frames.length,paused:p.paused,done:p.done},"*");
  }
}
let replayDialog=null;
function openReplayViewer() {
  const record=readReplay();if(!record)return false;
  if(replayDialog)return true;
  const dialog=document.createElement("dialog");replayDialog=dialog;
  dialog.className="replay-dialog";dialog.dataset.replayControls="";
  dialog.innerHTML=`<div class="replay-toolbar">
    <strong>Combat replay</strong><button data-action="play">Play</button>
    <label>Speed <select><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
    <label>Timeline <input type="range" min="0" value="0"></label>
    <span data-time>0:00</span><button data-action="close">Close</button>
  </div><iframe title="Isolated combat replay" sandbox="allow-scripts" src="./index.html?replay-viewer=1"></iframe>`;
  document.body.appendChild(dialog);
  const frame=dialog.querySelector("iframe"),play=dialog.querySelector('[data-action="play"]');
  const range=dialog.querySelector("input"),speed=dialog.querySelector("select"),time=dialog.querySelector("[data-time]");
  range.max=record.frames.length;
  let playing=false;
  const send=(type,extra={})=>frame.contentWindow.postMessage({type:"soulbound-replay-"+type,...extra},"*");
  const listener=event=>{
    if(event.source!==frame.contentWindow)return;
    if(event.data?.type==="soulbound-replay-ready")send("load",{record});
    if(event.data?.type==="soulbound-replay-status"){
      const s=event.data;playing=!s.paused;play.textContent=playing?"Pause":"Play";
      range.value=s.tick;time.textContent=Math.floor(s.tick/7200)+":"+String(Math.floor(s.tick/120)%60).padStart(2,"0");
    }
  };
  window.addEventListener("message",listener);
  play.onclick=()=>{playing=!playing;send("play",{play:playing});play.textContent=playing?"Pause":"Play";};
  speed.onchange=()=>send("speed",{speed:Number(speed.value)});
  range.oninput=()=>{playing=false;send("seek",{tick:Number(range.value)});};
  dialog.querySelector('[data-action="close"]').onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>{
    window.removeEventListener("message",listener);dialog.remove();replayDialog=null;
  },{once:true});
  dialog.showModal();return true;
}
function replayMenuKey(key) {
  if(game.mode==="title"&&key==="d"){game.mode="replay-menu";game.replayStatsPage=false;return true;}
  if(game.mode!=="replay-menu")return false;
  if(key==="escape")game.mode="title";
  if(key==="r")setReplayEnabled(!replayEnabled());
  if(key==="arrowright"||key==="arrowleft")game.replayStatsPage=!game.replayStatsPage;
  if(key==="enter")openReplayViewer();
  return true;
}
function drawReplayMenu(ctx) {
  const r=readReplay();
  if(game.replayStatsPage){
    const stats=readReplayStats(),last=stats[stats.length-1],m=last?.metrics;
    const comparisons={};
    for(const item of stats)if(item?.path&&item.metrics){
      const c=comparisons[item.path]||={runs:0,damage:0};
      c.runs++;c.damage+=item.metrics.damage||0;
    }
    drawOverlay(ctx,"Battle analytics",[
      last?"Survival "+(last.ticks/120).toFixed(1)+"s · damage "+(m?.damage||0)+
        " · sword accuracy "+(m?.swings?Math.round(m.landed/m.swings*100):0)+"%":"No records yet",
      last?"Abilities "+Object.entries(m?.abilities||{}).map(([k,v])=>k+" "+v).join(" · "):"",
      Object.entries(comparisons).map(([k,v])=>k+" "+Math.round(v.damage/v.runs)).join(" · "),
      "Left/right · records  /  Esc · title"
    ],"#e3c99a");return;
  }
  drawOverlay(ctx,"Combat records",[
    "R · recording "+(replayEnabled()?"on":"off"),
    r?"Enter · watch last run · score "+r.summary.score:"No saved replay yet",
    "Left/right · analytics  /  Esc · title"
  ],"#e3c99a");
}
