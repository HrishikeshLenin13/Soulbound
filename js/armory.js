// Collection copy recovered from the VS Code backup. Combat values come from
// AWAKENING_PATHS and BLADE_STATS so the display follows balance changes.
const COLLECTION_DETAILS = {
  "eclipse-fang": {
    element: "Darkness",
    description: "Fast shadow blade for attacks and master at repositioning"
  },
  "crimson-sovereign": {element:"Blood", description:"Counter focused strikes with strong finishers."},
  stormbreaker: {element:"Lightning", description:"Mobile attacks that chain between nearby enemies."},
  "frostbound-oath": {element:"Frost", description:"Control space with slows and defensive techniques."},
  "celestial-verdict": {element:"Radiance", description:"Precise ranged pressure with extended reach."},
  "void-requiem": {element:"Void", description:"Pull groups together and capitalize on low health."}
};
const ARMORY_TRADEOFFS={
  "eclipse-fang":["Fast critical strikes","Shorter reach"],
  "crimson-sovereign":["Strong counters","Slower swings"],
  stormbreaker:["Mobile chain attacks","Lower single-target damage"],
  "frostbound-oath":["Slows and defense","Slower attacks"],
  "celestial-verdict":["Precise ranged pressure","Weaker close swings"],
  "void-requiem":["Grouped damage at low health","Costly techniques"]
};
const ARMORY_PLAYSTYLES={
  "eclipse-fang":"Mobile critical strikes",
  "crimson-sovereign":"Directional parries and counterattacks",
  stormbreaker:"Fast movement and grouped enemies",
  "frostbound-oath":"Defensive crowd control",
  "celestial-verdict":"Ranged pressure and precise spacing",
  "void-requiem":"Risky close-range area control"
};
const ARMORY_STAGES=["Dormant Blade","Awakened Blade","Ascended Blade"];
function armoryStats(path, form=0) {
  const base=BLADE_STATS[ARMORY_STAGES[form]||ARMORY_STAGES[0]];
  return {
    damage:Math.round(base.damage*path.stats[0]*(form===2?1.12:1)),
    speed:+(1/Math.max(.12,base.attackCooldown*path.stats[1])).toFixed(2),
    reach:Math.round(base.range*path.stats[2]),
    charge:path.chargeCost
  };
}
function armoryIsOpen() {
  return typeof document!=="undefined" && document.getElementById("weapon-collection")?.hidden===false;
}
function armoryMenuKey(key) {
  if(game.mode==="title"&&key==="f4"){openArmory();return true;}
  return false;
}
let armoryForm=0,armoryReturnFocus=null;
function openArmory() {
  const panel=document.getElementById("weapon-collection");
  if(!panel||game.mode!=="title")return;
  armoryReturnFocus=document.activeElement;armoryForm=0;panel.hidden=false;
  renderArmory();document.getElementById("close-collection").focus();
}
function closeArmory() {
  const panel=document.getElementById("weapon-collection");if(!panel)return;
  panel.hidden=true;armoryReturnFocus?.focus?.();
}
function drawArmoryPreview(canvas,path,form) {
  const ctx=canvas.getContext("2d");if(!ctx)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();ctx.translate(20,canvas.height/2);
  const length=weaponArtSpec(path.id,form)?.length||44+form*8;
  const scale=Math.min(2.2,(canvas.width-36)/length);ctx.scale(scale,scale);
  if(!drawWeaponArt(ctx,path.id,form)){
    const length=36+form*8;ctx.fillStyle=path.color;ctx.beginPath();
    ctx.moveTo(0,-3);ctx.lineTo(length-6,-3-form);ctx.lineTo(length,0);
    ctx.lineTo(length-6,3+form);ctx.lineTo(0,3);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
function renderArmory() {
  const grid=document.getElementById("collection-grid");if(!grid)return;
  grid.replaceChildren();
  const featured=["crimson-sovereign","celestial-verdict"];
  const paths=[...featured.map(id=>AWAKENING_BY_ID[id]),...AWAKENING_PATHS.filter(p=>!featured.includes(p.id))];
  for(const path of paths){
    const card=document.createElement("article");card.className="weapon-card";
    card.style.setProperty("--weapon-color",path.color);
    const preview=document.createElement("div");preview.className="weapon-preview";
    const sprite=document.createElement("canvas");sprite.width=180;sprite.height=70;
    sprite.setAttribute("aria-label",path.name+" "+["sealed","awakened","ultimate"][armoryForm]+" preview");
    preview.appendChild(sprite);card.appendChild(preview);drawArmoryPreview(sprite,path,armoryForm);
    const title=document.createElement("h2");title.textContent=path.name;card.appendChild(title);
    const element=document.createElement("div");element.className="weapon-element";
    element.textContent=COLLECTION_DETAILS[path.id].element;card.appendChild(element);
    const desc=document.createElement("p");desc.textContent=COLLECTION_DETAILS[path.id].description;
    card.appendChild(desc);
    const [strength,weakness]=ARMORY_TRADEOFFS[path.id];
    const trade=document.createElement("p");trade.textContent="Strength · "+strength+" / Weakness · "+weakness;
    card.appendChild(trade);
    const style=document.createElement("p");style.textContent="Playstyle · "+ARMORY_PLAYSTYLES[path.id];
    card.appendChild(style);
    const stats=armoryStats(path,armoryForm);
    for(const [label,value,max] of [["Damage",stats.damage,80],["Swings/s",stats.speed,5],["Reach",stats.reach,120]]){
      const row=document.createElement("div");row.className="weapon-stat";
      const name=document.createElement("div");name.className="weapon-stat-label";name.textContent=label+" · "+value;
      const track=document.createElement("div");track.className="weapon-stat-track";
      const fill=document.createElement("div");fill.className="weapon-stat-fill";
      fill.style.width=Math.min(100,value/max*100)+"%";track.appendChild(fill);row.append(name,track);card.appendChild(row);
    }
    const forms=document.createElement("div");forms.className="weapon-transformations";
    forms.textContent=path.awaken+" / "+path.ultimate;card.appendChild(forms);
    const equip=document.createElement("button");equip.type="button";
    equip.textContent=game.mastery.selected===path.id?"Equipped":"Equip "+path.name;
    equip.addEventListener("click",()=>{selectAwakening(path.id);closeArmory();});
    card.appendChild(equip);grid.appendChild(card);
  }
  document.querySelectorAll("[data-form]").forEach(button=>button.setAttribute("aria-pressed",String(Number(button.dataset.form)===armoryForm)));
  renderArmoryComparison();
}
function renderArmoryComparison() {
  const a=document.getElementById("compare-first"),b=document.getElementById("compare-second");
  if(!a||!b)return;
  const first=AWAKENING_BY_ID[a.value],second=AWAKENING_BY_ID[b.value];
  if(!first||!second)return;
  const result=document.getElementById("comparison-results");result.replaceChildren();
  const x=armoryStats(first,armoryForm),y=armoryStats(second,armoryForm);
  for(const [label,key,lower] of [["Damage","damage",false],["Swings/s","speed",false],["Reach","reach",false],["Charge cost","charge",true]]){
    const row=document.createElement("div");row.className="comparison-row";
    for(const [value,win] of [[x[key],lower?x[key]<y[key]:x[key]>y[key]],[label,false],[y[key],lower?y[key]<x[key]:y[key]>x[key]]]){
      const cell=document.createElement("span");cell.textContent=value;if(win)cell.className="comparison-winner";row.appendChild(cell);
    }
    result.appendChild(row);
  }
}
function initArmory() {
  const panel=document.getElementById("weapon-collection");if(!panel)return;
  for(const [id,selected] of [["compare-first",0],["compare-second",1]]){
    const select=document.getElementById(id);
    for(const path of AWAKENING_PATHS){const option=document.createElement("option");option.value=path.id;option.textContent=path.name;select.appendChild(option);}
    select.selectedIndex=selected;select.addEventListener("change",renderArmoryComparison);
  }
  document.getElementById("close-collection").addEventListener("click",closeArmory);
  document.getElementById("jump-comparison").addEventListener("click",()=>{
    document.getElementById("weapon-comparison").scrollIntoView({block:"start"});
    document.getElementById("compare-first").focus({preventScroll:true});
  });
  panel.querySelectorAll("[data-form]").forEach(button=>button.addEventListener("click",()=>{
    armoryForm=Number(button.dataset.form);renderArmory();
  }));
  panel.addEventListener("click",event=>{if(event.target===panel)closeArmory();});
  document.addEventListener("keydown",event=>{
    if(event.key==="F4"&&(armoryIsOpen()||game.mode==="title")){
      event.preventDefault();event.stopPropagation();if(armoryIsOpen())closeArmory();else openArmory();return;
    }
    if(!armoryIsOpen())return;
    event.stopPropagation();
    if(event.key==="Escape"){event.preventDefault();closeArmory();return;}
    if(event.key==="Tab"){
      const items=[...panel.querySelectorAll("button,select")].filter(el=>!el.disabled);
      if(event.shiftKey&&document.activeElement===items[0]){event.preventDefault();items.at(-1).focus();}
      else if(!event.shiftKey&&document.activeElement===items.at(-1)){event.preventDefault();items[0].focus();}
    }
  },true);
  window.addEventListener("weapon-art-ready",()=>{if(armoryIsOpen())renderArmory();});
}
initArmory();
