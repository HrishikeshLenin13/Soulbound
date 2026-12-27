// Additive bonuses are summed before multipliers and clamped once at the end.
function resolveModifier(base,additions=[],multipliers=[],min=-Infinity,max=Infinity) {
  const value=(base+additions.reduce((a,b)=>a+b,0))*multipliers.reduce((a,b)=>a*b,1);
  return Math.max(min,Math.min(max,value));
}
function buildSynergies(player) {
  const u=player.upgrades,g=player.gear,s=player.skillBonuses,out={};
  if(g.crit&&u.precision)out.crit=.02;
  if((g.armor||s.armor)&&u.armor)out.armor=.02;
  if(s.speed&&u.swift)out.speed=.03;
  if(g.blast&&u.economy)out.cost=2;
  if(u.frost&&(g.armor||s.armor))out.frost=.05;
  return out;
}
function resolvePlayerBuild(player,stats) {
  const u=player.upgrades,g=player.gear,s=player.skillBonuses;
  player.buildSynergies=buildSynergies(player);
  return {
    damage:resolveModifier(stats.damage,[(u.power||0)*4,g.attack||0,s.attack||0]),
    range:resolveModifier(stats.range,[g.range||0,s.range||0]),
    cooldown:stats.attackCooldown*(1-resolveModifier(0,[g.haste||0,s.haste||0],[], -.15,.3)),
    blast:resolveModifier(stats.blastDamage,[(u.flux||0)*8],[Math.pow(1.15,u.blastcrit||0),
      1+(g.blast||0)+(s.blast||0)]),
    cost:Math.max(10,stats.blastCost-(u.economy||0)*2-(player.buildSynergies.cost||0)),
  };
}
function previewUpgrade(player,upgrade) {
  const copy=Object.assign(Object.create(Object.getPrototypeOf(player)),player,{upgrades:{...player.upgrades},
    gear:{...player.gear},skillBonuses:{...player.skillBonuses}});
  if(!applyUpgrade(copy,upgrade))return null;
  return {damage:copy.damage-player.damage,health:copy.maxHealth-player.maxHealth,
    speed:copy.speed-player.speed,energy:copy.maxEnergy-player.maxEnergy,
    blast:Math.round((copy.blastDamage-player.blastDamage)*10)/10};
}
function buildSummaryRows(player) {
  const rows=[];
  for(const [id,level] of Object.entries(player.upgrades)){
    const option=UPGRADE_OPTIONS.find(x=>x.id===id);
    if(option&&level)rows.push(option.label+" ×"+level+" · "+option.description);
  }
  for(const [key,value] of Object.entries(player.gear))if(value)rows.push("Equipment · "+key+" "+value);
  for(const [key,value] of Object.entries(player.skillBonuses))if(value)rows.push("Skill · "+key+" "+value);
  for(const [key,value] of Object.entries(player.buildSynergies||{}))rows.push("Synergy · "+key+" "+value);
  return rows;
}
function buildMenuKey(key) {
  if(["playing","paused"].includes(game.mode)&&key==="v"){
    game.buildReturn=game.mode;game.buildPage=0;game.mode="build-summary";
    mouse.down=false;mouse.charging=false;mouse.attackBuffer=0;clearMovementKeys();return true;
  }
  if(game.mode!=="build-summary")return false;
  if(key==="escape"||key==="v")game.mode=game.buildReturn||"paused";
  const pages=Math.max(1,Math.ceil(buildSummaryRows(game.player).length/10));
  if(key==="arrowleft"||key==="arrowright")game.buildPage=(game.buildPage+(key==="arrowright"?1:pages-1))%pages;
  return true;
}
function drawBuildSummary(ctx) {
  const rows=buildSummaryRows(game.player),p=game.player;
  ctx.save();ctx.fillStyle="#100e20";ctx.fillRect(40,24,880,492);ctx.textAlign="left";
  ctx.fillStyle="#e9d5ff";ctx.font="bold 24px sans-serif";ctx.fillText("Build summary",72,65);
  ctx.font="15px sans-serif";ctx.fillStyle="#67e8f9";
  ctx.fillText("Sword "+p.damage+" · Range "+p.swordRange+" · Blast "+Math.round(p.blastDamage)+" · Cost "+p.blastCost,72,96);
  ctx.fillStyle="#cbd5e1";
  rows.slice(game.buildPage*10,game.buildPage*10+10).forEach((row,i)=>ctx.fillText(row,76,133+i*33,805));
  if(!rows.length)ctx.fillText("No active modifiers yet.",76,140);
  ctx.fillStyle="#94a3b8";ctx.fillText("← → pages · Esc return",72,490);ctx.restore();
}
function upgradePreviewText(player,option) {
  const d=previewUpgrade(player,option);
  if(!d)return "";
  return Object.entries(d).filter(([,v])=>v!==0).map(([k,v])=>k+" "+(v>0?"+":"")+v).join(" · ");
}
function drawUpgradeIcons(ctx,choices) {
  if(typeof UPGRADE_ART==="undefined")return;
  choices.forEach((choice,i)=>{
    const src=UPGRADE_ART[choice.id];if(!src)return;
    const image=weaponImage({src});if(image)ctx.drawImage(image,146,270+i*24,18,18);
  });
}
function drawUpgradeChoices(ctx,player,choices) {
  ctx.save();ctx.fillStyle="rgba(7,6,14,.92)";ctx.fillRect(0,0,GAME_WIDTH,GAME_HEIGHT);
  ctx.textAlign="left";ctx.font="bold 28px Trebuchet MS, sans-serif";ctx.fillStyle="#e9d5ff";
  ctx.fillText("Choose a blessing",220,105);
  choices.forEach((choice,i)=>{
    const y=136+i*112;
    ctx.fillStyle="#19152b";ctx.fillRect(220,y,520,100);
    ctx.fillStyle="#a78bfa";ctx.fillRect(220,y,3,100);
    const src=typeof UPGRADE_ART!=="undefined"?UPGRADE_ART[choice.id]:null;
    const img=src?weaponImage({src}):null;
    if(img)ctx.drawImage(img,235,y+22,48,48);
    else {ctx.fillStyle="#67e8f9";ctx.font="bold 22px sans-serif";ctx.fillText(String(i+1),248,y+57);}
    ctx.font="bold 18px Trebuchet MS, sans-serif";ctx.fillStyle="#e9d5ff";
    ctx.fillText((i+1)+" · "+choice.label,296,y+27);
    ctx.font="15px Trebuchet MS, sans-serif";ctx.fillStyle="#cbd5e1";
    ctx.fillText(choice.description,296,y+51,430);
    ctx.fillStyle="#67e8f9";ctx.fillText(upgradePreviewText(player,choice)||"Effect on hit / activation",296,y+75,430);
  });
  ctx.restore();
}
