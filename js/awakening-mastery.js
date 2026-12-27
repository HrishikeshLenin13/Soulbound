// Mastery is separate from the existing profile and dungeon checkpoint.
const MASTERY_KEY = "soulbound-awakening-mastery";
const MASTERY_VERSION = 1;
const MASTERY_BASE = [
  ["hit",25,"Land 25 sword hits"],["finisher",8,"Land 8 combo finishers"],
  ["charged",8,"Land 8 charged strikes"],["critical",6,"Land 6 critical hits"],
  ["counter",5,"Land 5 counterattacks"],["parry",5,"Perfectly parry 5 attacks"],
  ["signature",3,"Land 3 ultimate signatures"],["boss",2,"Defeat 2 bosses"],
];
const MASTERY_FOCUS = {
  "eclipse-fang":["mobility","Land 6 charged strikes during a dash"],
  "crimson-sovereign":["reversal","Heal with 6 successful reversals"],
  stormbreaker:["chain","Chain lightning to 6 enemies"],
  "frostbound-oath":["barrier","Block 6 attacks with a frost barrier"],
  "celestial-verdict":["ranged","Land 6 radiant slashes"],
  "void-requiem":["pull","Pull 6 enemies with a rift"],
};
const MASTERY_TECHNIQUES = {
  "eclipse-fang":"Night pursuit", "crimson-sovereign":"Scarlet renewal", stormbreaker:"Arc discharge",
  "frostbound-oath":"Rime ward", "celestial-verdict":"Solar echo", "void-requiem":"Rift grasp",
};
function masteryMilestones(id) {
  const focus = MASTERY_FOCUS[id];
  if (!focus) return [];
  return [...MASTERY_BASE.slice(0,4),[focus[0],6,focus[1]],...MASTERY_BASE.slice(4),
    ["trial",1,"Complete this weapon's awakening trial"]];
}
function emptyAwakeningMastery() {
  return {version:MASTERY_VERSION,selected:null,progress:{},claimed:{},trials:{},cosmetics:{}};
}
let masteryReadOnly=false;
function readAwakeningMastery() {
  const data=emptyAwakeningMastery();
  try {
    const raw=JSON.parse(localStorage.getItem(MASTERY_KEY)||"{}");
    if(Number.isInteger(raw.version)&&raw.version>MASTERY_VERSION) masteryReadOnly=true;
    // Version 0 used a weapons map for counters and a selected weapon ID.
    if(!raw.version&&raw.weapons&&!raw.progress) raw.progress=raw.weapons;
    if (AWAKENING_BY_ID[raw.selected]) data.selected=raw.selected;
    for(const path of AWAKENING_PATHS) {
      const counters={};
      for(const [event] of masteryMilestones(path.id)) {
        const n=raw.progress?.[path.id]?.[event];
        if(Number.isFinite(n)&&n>=0) counters[event]=Math.min(100000,Math.floor(n));
      }
      data.progress[path.id]=counters;
      data.claimed[path.id]=Array.isArray(raw.claimed?.[path.id]) ?
        [...new Set(raw.claimed[path.id].filter(i=>Number.isInteger(i)&&i>=0&&i<10))] : [];
      masteryMilestones(path.id).forEach(([event,goal],i)=>{
        if((counters[event]||0)>=goal&&!data.claimed[path.id].includes(i))data.claimed[path.id].push(i);
      });
      const trial=raw.trials?.[path.id];
      if(trial&&Number.isFinite(trial.score)&&trial.score>=0) {
        const scores={};
        for(let i=0;i<3;i++) if(Number.isFinite(trial.scores?.[i])&&trial.scores[i]>0) scores[i]=Math.floor(trial.scores[i]);
        data.trials[path.id]={score:Math.floor(trial.score),scores};
      }
      const cosmetic=raw.cosmetics?.[path.id];
      if(Number.isInteger(cosmetic)&&cosmetic>0&&cosmetic<=2&&data.claimed[path.id].includes(cosmetic===1?1:6))
        data.cosmetics[path.id]=cosmetic;
    }
  } catch {}
  return data;
}
let masteryDirty=false, masterySaveTimer=0;
function saveAwakeningMastery(data) {
  if(masteryReadOnly)return false;
  try {localStorage.setItem(MASTERY_KEY,JSON.stringify(data)); masteryDirty=false; return true;} catch {return false;}
}
function flushAwakeningMastery() {
  if(typeof game!=="undefined"&&masteryDirty)saveAwakeningMastery(game.mastery);
}
window.addEventListener("pagehide",flushAwakeningMastery);
function recordAwakeningEvent(event,id) {
  if(typeof game!=="undefined"&&game.runType==="trial"){recordTrialEvent(event,id);return;}
  if(!id||!AWAKENING_BY_ID[id]||typeof game==="undefined"||!game.mastery||game.runType==="training") return;
  const data=game.mastery, counts=data.progress[id]||=( {} );
  if(!masteryMilestones(id).some(([key])=>key===event)) return;
  counts[event]=Math.min(100000,(counts[event]||0)+1);
  const claimed=data.claimed[id]||=[];
  masteryMilestones(id).forEach(([key,goal],i)=>{
    if((counts[key]||0)>=goal&&!claimed.includes(i)) {
      claimed.push(i); masteryDirty=true;
      game.masteryNotice=AWAKENING_BY_ID[id].name+" mastery "+(i+1); game.masteryNoticeTime=2;
    }
  });
  masteryDirty=true;
}
function tickAwakeningMastery(dt) {
  if(!masteryDirty) return;
  masterySaveTimer+=dt;
  if(masterySaveTimer>=2) {masterySaveTimer=0; saveAwakeningMastery(game.mastery);}
}
function selectAwakening(id) {
  if(id!==null&&!AWAKENING_BY_ID[id]) return false;
  game.mastery.selected=id;
  saveAwakeningMastery(game.mastery); return true;
}
