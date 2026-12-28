// War equipment is owned by ID. Presets reference owned items and never copy them.
const WAR_MATERIALS=["Edge fragments","Ward fragments","Focus fragments"];
const WAR_RECIPES=[
  ["sun-oath",0,"keen"],["dawn-vestment",0,"warded"],["halo-relic",0,"channeling"],
  ["ember-katana",1,"crushing"],["cinder-coat",1,"vigorous"],["cinder-heart",1,"channeling"],
  ["night-cleaver",2,"keen"],["eclipse-mail",2,"warded"],["duelist-eye",2,"swift"],
  ["frost-tachi",3,"crushing"],["rime-plate",3,"vigorous"],["rime-sigil",3,"channeling"]
].map(([base,faction,affix])=>({id:base+"~"+affix,faction,cost:2}));
function createWarGear() {
  return {owned:[],equipped:{sword:null,armor:null,accessory:null},presets:[null,null],shards:0,materials:[0,0,0],levels:{}};
}
function cleanWarLoadout(raw,owned) {
  const result={sword:null,armor:null,accessory:null};
  for(const slot of EQUIPMENT_SLOTS)if(owned.includes(raw?.[slot])&&ITEM_BY_ID[raw[slot]]?.slot===slot)
    result[slot]=raw[slot];
  return result;
}
function decodeWarGear(raw) {
  const gear=createWarGear();
  gear.owned=[...new Set((Array.isArray(raw?.owned)?raw.owned:[]).filter(id=>WAR_RECIPES.some(r=>r.id===id)&&ITEM_BY_ID[id]))];
  gear.equipped=cleanWarLoadout(raw?.equipped,gear.owned);
  gear.presets=gear.presets.map((_,i)=>raw?.presets?.[i]?cleanWarLoadout(raw.presets[i],gear.owned):null);
  gear.shards=Number.isInteger(raw?.shards)?Math.max(0,Math.min(9999,raw.shards)):0;
  for(let i=0;i<3;i++)gear.materials[i]=warInt(raw?.materials?.[i],9999);
  for(const id of gear.owned)gear.levels[id]=warInt(raw?.levels?.[id],2);
  return gear;
}
function warMaterialSlot(id) {return EQUIPMENT_SLOTS.indexOf(ITEM_BY_ID[id]?.slot);}
function warGearItem(g,id) {
  const item=ITEM_BY_ID[id];if(!item)return null;
  return forgeVariant(ITEM_BY_ID[item.baseId||item.id],item.affix||"",g.levels[id]||0)||item;
}
function warGearLoadout(g) {
  return Object.fromEntries(EQUIPMENT_SLOTS.map(slot=>[slot,warGearItem(g,g.equipped[slot])?.id||null]));
}
function enhanceWarGear(w,id) {
  const g=w.gear,r=WAR_RECIPES.find(x=>x.id===id),slot=warMaterialSlot(id),level=g.levels[id]||0;
  if(!r||!g.owned.includes(id)||slot<0||level>=2||g.shards<3||g.materials[slot]<2||w.marks[r.faction]<2)return false;
  g.shards-=3;g.materials[slot]-=2;w.marks[r.faction]-=2;g.levels[id]=level+1;return true;
}
function warStatDelta(item,current) {
  const keys=[...new Set([...Object.keys(item?.stats||{}),...Object.keys(current?.stats||{})])];
  return keys.map(key=>key+" "+((item?.stats[key]||0)-(current?.stats[key]||0)>0?"+":"")+
    +( ((item?.stats[key]||0)-(current?.stats[key]||0)).toFixed(3) )).join(" · ");
}
function craftWarGear(w,id) {
  const recipe=WAR_RECIPES.find(r=>r.id===id),g=w.gear;
  const slot=warMaterialSlot(id);
  if(!recipe||g.owned.includes(id)||g.shards<2||slot<0||g.materials[slot]<2||w.marks[recipe.faction]<recipe.cost||!ITEM_BY_ID[id])return false;
  g.shards-=2;g.materials[slot]-=2;w.marks[recipe.faction]-=recipe.cost;g.owned.push(id);g.levels[id]=0;return true;
}
function equipWarGear(g,id) {
  const item=ITEM_BY_ID[id];
  if(!g.owned.includes(id)||!EQUIPMENT_SLOTS.includes(item?.slot))return false;
  g.equipped[item.slot]=g.equipped[item.slot]===id?null:id;return true;
}
function saveWarPreset(g,slot) {
  if(![0,1].includes(slot))return false;
  g.presets[slot]={...g.equipped};return true;
}
function loadWarPreset(g,slot) {
  if(!g.presets[slot])return false;
  g.equipped=cleanWarLoadout(g.presets[slot],g.owned);return true;
}
function warGearList(filter) {
  return WAR_RECIPES.filter(r=>filter===0||ITEM_BY_ID[r.id]?.slot===EQUIPMENT_SLOTS[filter-1]);
}
function warGearKey(key) {
  if(game.mode==="spirit-war"&&key==="i"){game.mode="spirit-gear";game.warGearIndex=0;game.warGearFilter=0;game.warPreset=0;game.warNotice="";return true;}
  if(game.mode!=="spirit-gear")return false;
  const g=game.spirit.gear,list=warGearList(game.warGearFilter),id=list[game.warGearIndex]?.id;
  let changed=false;
  if(key==="escape"){game.mode="spirit-war";return true;}
  if(key==="arrowup"||key==="arrowdown")game.warGearIndex=(game.warGearIndex+(key==="arrowdown"?1:-1)+list.length)%list.length;
  if(key==="arrowleft"||key==="arrowright"){
    game.warGearFilter=(game.warGearFilter+(key==="arrowright"?1:3))%4;game.warGearIndex=0;
  }
  if(key==="c"){changed=craftWarGear(game.spirit,id);game.warNotice=changed?"Crafted":"Need 2 shards, 2 fragments and 2 marks; unique items only";}
  if(key==="u"){changed=enhanceWarGear(game.spirit,id);game.warNotice=changed?"Enhanced":"Need 3 shards, 2 fragments and 2 marks; max +2";}
  if(key==="enter"){changed=equipWarGear(g,id);game.warNotice=changed?"Equipment updated":"Craft this item first";}
  if(key==="p")game.warPreset=1-game.warPreset;
  if(key==="s"){changed=saveWarPreset(g,game.warPreset);game.warNotice="Preset saved";}
  if(key==="l"){changed=loadWarPreset(g,game.warPreset);game.warNotice=changed?"Preset loaded":"Preset is empty";}
  if(changed){saveSpiritWar(game.spirit);if(key==="c"||key==="u")playWarCue("forge");}
  return true;
}
function spiritGearStatus() {
  const list=warGearList(game.warGearFilter),item=ITEM_BY_ID[list[game.warGearIndex]?.id];
  return (item?.name||"No item")+" · shards "+game.spirit.gear.shards;
}
function drawSpiritGear(ctx) {
  const g=game.spirit.gear,list=warGearList(game.warGearFilter),r=list[game.warGearIndex],item=warGearItem(g,r?.id);
  ctx.save();ctx.fillStyle="#100d20";ctx.fillRect(38,22,884,496);ctx.textAlign="left";
  ctx.fillStyle="#e7c6ff";ctx.font="bold 27px Trebuchet MS, sans-serif";ctx.fillText("War forge & loadouts",70,62);
  ctx.font="15px Trebuchet MS, sans-serif";ctx.fillStyle="#b8a8cf";
  ctx.fillText(["All","Swords","Armor","Accessories"][game.warGearFilter]+" · shards "+g.shards+" · ←→ filter",70,90);
  const start=Math.max(0,game.warGearIndex-5);
  list.slice(start,start+9).forEach((entry,j)=>{
    const index=start+j;ctx.fillStyle=index===game.warGearIndex?"#67e8f9":"#cbd5e1";
    ctx.fillText((index===game.warGearIndex?"▸ ":"  ")+ITEM_BY_ID[entry.id].name+(g.owned.includes(entry.id)?" ✓":""),70,128+j*31,365);
  });
  ctx.fillStyle="#e7c6ff";ctx.fillText(item?.name||"",465,130,405);
  ctx.fillStyle="#cbd5e1";ctx.fillText(item?describeItemStats(item):"",465,162,405);
  if(item){
    const current=warGearItem(g,g.equipped[item.slot]);
    ctx.fillText("Equipped: "+(current?.name||"None"),465,200,405);
    ctx.fillText(current?describeItemStats(current):"No slot bonuses",465,229,405);
    ctx.fillText("Delta: "+warStatDelta(item,current),465,250,405);
    ctx.fillStyle="#ffe3a2";ctx.fillText(WAR_FACTIONS[r.faction].short+" marks "+game.spirit.marks[r.faction]+" · "+WAR_MATERIALS[warMaterialSlot(r.id)]+" "+g.materials[warMaterialSlot(r.id)],465,276,410);
  }
  ctx.fillStyle="#b8a8cf";ctx.fillText("Preset "+(game.warPreset+1)+" · P switch · S save · L load",465,310,410);
  ctx.fillText("C craft · U enhance · Enter equip",465,342,410);
  ctx.fillStyle="#67e8f9";ctx.fillText(game.warNotice||"",465,381,410);
  ctx.fillStyle="#b8a8cf";ctx.fillText("↑↓ select · Esc command board",70,487);ctx.restore();
}
