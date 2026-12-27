// Optional loadouts apply to a run at its start. Balanced retains the original rules.
const WORLD_MODIFIERS={
  balanced:{name:"Balanced",description:"Original reach and timing.",reach:1,speed:1},
  reach:{name:"Long edge",description:"+12% reach, 12% slower swings.",reach:1.12,speed:1.12},
  swift:{name:"Quick edge",description:"10% faster swings, 15% less reach.",reach:.85,speed:.9}
};
const WORLD_BLASTS={
  standard:{name:"Standard",description:"Original spirit blast.",cost:0},
  lance:{name:"Lance",description:"One fast, focused shot. +4 spirit.",cost:4},
  scatter:{name:"Scatter",description:"Three short-range shots. +2 spirit.",cost:2}
};
const WORLD_BRANCHES={
  balanced:{name:"Balanced",description:"Original transformation duration."},
  tempo:{name:"Tempo",description:"Finisher repeats a path technique. Forms last 3s longer, cooldown +4s."},
  force:{name:"Force",description:"Finishers burst. Ultimate damage +8%, forms end 2s earlier."}
};
function normalizeWorldLoadout(raw) {
  return {modifier:Object.hasOwn(WORLD_MODIFIERS,raw?.modifier)?raw.modifier:"balanced",
    blast:Object.hasOwn(WORLD_BLASTS,raw?.blast)?raw.blast:"standard",
    branch:Object.hasOwn(WORLD_BRANCHES,raw?.branch)?raw.branch:"balanced"};
}
function applyWorldLoadoutStats(player) {
  const load=normalizeWorldLoadout(player.loadout),m=WORLD_MODIFIERS[load.modifier];
  player.swordRange*=m.reach;player.swingDuration*=m.speed;player.attackCooldown*=m.speed;
  player.blastCost+=WORLD_BLASTS[load.blast].cost;
}
function worldFormDuration(player,ultimate) {
  const branch=player.loadout?.branch;
  return (ultimate?AWAKENING_RULES.ultimateTime:AWAKENING_RULES.awakenTime)+(branch==="tempo"?3:branch==="force"?-2:0);
}
function worldFormCooldown(player) {return AWAKENING_RULES.cooldown+(player.loadout?.branch==="tempo"?4:0);}
function worldLoadoutKey(key) {
  if(["title","world-map"].includes(game.mode)&&key==="i"){game.loadoutReturn=game.mode;game.mode="world-loadout";game.loadoutRow=0;return true;}
  if(game.mode!=="world-loadout")return false;
  if(key==="escape"){game.mode=game.loadoutReturn||"title";return true;}
  if(key==="arrowup")game.loadoutRow=(game.loadoutRow+2)%3;
  if(key==="arrowdown")game.loadoutRow=(game.loadoutRow+1)%3;
  if(key==="arrowleft"||key==="arrowright"){
    const field=["modifier","blast","branch"][game.loadoutRow];
    const options=Object.keys([WORLD_MODIFIERS,WORLD_BLASTS,WORLD_BRANCHES][game.loadoutRow]);
    const l=game.worldProgress.loadout,step=key==="arrowright"?1:-1;
    l[field]=options[(options.indexOf(l[field])+step+options.length)%options.length];
    saveWorldProgress(game.worldProgress);
  }
  return true;
}
function drawWorldLoadout(ctx) {
  const l=game.worldProgress.loadout,fields=["modifier","blast","branch"];
  const catalogs=[WORLD_MODIFIERS,WORLD_BLASTS,WORLD_BRANCHES];
  ctx.save();ctx.fillStyle="rgba(9,7,19,.97)";ctx.fillRect(52,28,856,484);
  ctx.textAlign="left";ctx.fillStyle="#d8c8ff";ctx.font="bold 25px Trebuchet MS, sans-serif";
  ctx.fillText("Weapon inspection & loadout",84,70);ctx.font="17px Trebuchet MS, sans-serif";
  fields.forEach((field,i)=>{
    const option=catalogs[i][l[field]],y=135+i*92;
    ctx.fillStyle=i===game.loadoutRow?"#67e8f9":"#cbd5e1";
    ctx.fillText((i===game.loadoutRow?"▸ ":"   ")+field+" · "+option.name,90,y);
    ctx.fillStyle="#94a3b8";ctx.fillText(option.description,110,y+25);
  });
  const path=AWAKENING_BY_ID[game.mastery.selected];
  ctx.fillStyle="#c4b5fd";ctx.fillText("Sword · "+(path?.name||"Original blade"),90,420);
  ctx.fillStyle="#94a3b8";ctx.fillText("Up/down · category   Left/right · choice   Esc · back",84,480);
  ctx.restore();
}

// Holding guard blocks frontal hits at a spirit cost. A timed parry takes priority.
function worldDirectionalBlock(player,origin,amount) {
  if(typeof keys==="undefined"||!keys.g||!origin||player.energy<6||
    (player.swing&&player.swing.progress<.65))return amount;
  const angle=Number.isFinite(origin.vx)&&Number.isFinite(origin.vy)?
    Math.atan2(-origin.vy,-origin.vx):Math.atan2(origin.y-player.y,origin.x-player.x);
  if(!Number.isFinite(angle)||Math.abs(angleDiff(angle,player.aimAngle))>Math.PI/3)return amount;
  player.energy-=6;return amount*.55;
}
