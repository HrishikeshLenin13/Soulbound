// Separate storage keeps older profile and dungeon checkpoints intact.
const WORLD_SAVE_KEY="soulbound-world-beyond-v1";
const WORLD_BACKUP_KEY=WORLD_SAVE_KEY+"-backup";
function emptyWorldProgress() {
  return {version:1,completed:[],discovered:[],choices:{},secrets:[],regionSecrets:[],rivalWins:{},tournaments:[],records:{},raids:{},raidPractice:{},challenges:{},loadout:normalizeWorldLoadout(null)};
}
function decodeWorldProgress(raw) {
  try {
    const data=JSON.parse(raw||"null");
    if(!data||data.version!==1)return null;
    const p=emptyWorldProgress();
    p.loadout=normalizeWorldLoadout(data.loadout);
    // Accept only the contiguous chapter prefix to prevent broken progression.
    for(let i=0;i<WORLD_CHAPTERS.length&&Array.isArray(data.completed)&&data.completed.includes(i);i++)p.completed.push(i);
    p.discovered=[...new Set((Array.isArray(data.discovered)?data.discovered:[]).filter(i=>Number.isInteger(i)&&worldRegionUnlocked(p,i)))];
    for(const id of p.completed) if([0,1].includes(data.choices?.[id]))p.choices[id]=data.choices[id];
    p.secrets=[...new Set((Array.isArray(data.secrets)?data.secrets:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<WORLD_CHAPTERS.length))];
    p.regionSecrets=[...new Set((Array.isArray(data.regionSecrets)?data.regionSecrets:p.secrets.map(id=>WORLD_CHAPTERS[id].region))
      .filter(i=>Number.isInteger(i)&&i>=0&&i<WORLD_REGIONS.length))];
    for(let i=0;i<WORLD_RIVALS.length;i++)if(Number.isFinite(data.rivalWins?.[i])&&data.rivalWins[i]>0)
      p.rivalWins[i]=Math.min(100,Math.floor(data.rivalWins[i]));
    p.tournaments=(Array.isArray(data.tournaments)?data.tournaments:[]).filter(x=>
      x&&Number.isInteger(x.seed)&&[0,1,2].includes(x.difficulty)&&Number.isFinite(x.wins)&&x.wins>=0&&x.wins<=3
    ).slice(-30);
    for(let i=0;i<3;i++)if(Number.isInteger(data.challenges?.[i])&&data.challenges[i]>=0)p.challenges[i]=Math.min(i===1?8:3,data.challenges[i]);
    for(let i=0;i<8;i++)if([1,2,3].includes(data.raids?.[i]))p.raids[i]=data.raids[i];
    for(let i=0;i<8;i++)if([1,2,3].includes(data.raidPractice?.[i]))p.raidPractice[i]=data.raidPractice[i];
    for(const [k,v] of Object.entries(data.records||{}))if(/^\d{1,2}$/.test(k)&&Number(k)<WORLD_RIVALS.length&&Number.isFinite(v)&&v>0)p.records[k]=v;
    return p;
  } catch {return null;}
}
function readWorldProgress(storage=null) {
  try {
    storage ||= localStorage;
    const current=storage.getItem(WORLD_SAVE_KEY);
    return decodeWorldProgress(current)||decodeWorldProgress(storage.getItem(WORLD_BACKUP_KEY))||emptyWorldProgress();
  } catch {return emptyWorldProgress();}
}
function saveWorldProgress(progress,storage=null) {
  try {
    storage ||= localStorage;
    const old=storage.getItem(WORLD_SAVE_KEY);
    if(decodeWorldProgress(old))storage.setItem(WORLD_BACKUP_KEY,old);
    storage.setItem(WORLD_SAVE_KEY,JSON.stringify(progress));return true;
  } catch {return false;}
}
function completeWorldChapter(progress,id,choice) {
  if(!worldChapterUnlocked(progress,id)||![0,1].includes(choice))return false;
  if(progress.completed.includes(id))return false;
  progress.completed.push(id);progress.choices[id]=choice;
  return true;
}
function discoverWorldRegion(progress,id) {
  if(!worldRegionUnlocked(progress,id)||progress.discovered.includes(id))return false;
  progress.discovered.push(id);return true;
}
