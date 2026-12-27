// Stable item IDs keep forged equipment compatible with checkpoint validation.
const FORGE_AFFIXES = {
  sword: {keen: {crit:.04}, crushing: {attack:3, haste:-.02}},
  armor: {warded: {armor:.025}, vigorous: {health:8}},
  accessory: {swift: {speed:.025}, channeling: {blast:.06}},
};
const FORGE_ITEMS = ITEM_CATALOG.filter(item=>EQUIPMENT_SLOTS.includes(item.slot));
function forgeVariant(base,affix="",level=0) {
  if(!base||!EQUIPMENT_SLOTS.includes(base.slot)||!Number.isInteger(level)||level<0||level>2||
    (affix&&!FORGE_AFFIXES[base.slot][affix]))return null;
  const id=base.id+(affix?"~"+affix:"")+(level?"~u"+level:"");
  if(ITEM_BY_ID[id])return ITEM_BY_ID[id];
  const stats={...base.stats};
  for(const [key,value] of Object.entries(FORGE_AFFIXES[base.slot][affix]||{}))stats[key]=(stats[key]||0)+value;
  if(level){
    const key=base.slot==="sword"?"attack":base.slot==="armor"?"health":"blast";
    stats[key]=(stats[key]||0)+level*({attack:2,health:5,blast:.025}[key]);
  }
  return ITEM_BY_ID[id]={...base,id,baseId:base.id,affix,level,stats,
    name:(affix?affix[0].toUpperCase()+affix.slice(1)+" ":"")+base.name+(level?" +"+level:"")};
}
// Register the finite variants before loading saves.
for(const base of FORGE_ITEMS)for(const affix of ["",...Object.keys(FORGE_AFFIXES[base.slot])])
  for(let level=0;level<=2;level++)forgeVariant(base,affix,level);
function rollForgedItem(id,random) {
  const item=ITEM_BY_ID[id], choices=item&&FORGE_AFFIXES[item.slot];
  if(!choices||random()>.35)return id;
  const affixes=Object.keys(choices);
  return forgeVariant(item,affixes[Math.floor(random()*affixes.length)],0).id;
}
function forgeQuote(id,action,affix="") {
  const item=ITEM_BY_ID[id];if(!item||!EQUIPMENT_SLOTS.includes(item.slot))return null;
  const base=ITEM_BY_ID[item.baseId||item.id],level=item.level||0;
  if(action==="dismantle")return {gold:Math.floor(([15,28,50,85,130][item.rarity]+10)/3),id:null};
  if(action==="temper"&&!item.affix&&FORGE_AFFIXES[item.slot][affix])
    return {gold:-(20+item.rarity*10),id:forgeVariant(base,affix,level).id};
  if(action==="upgrade"&&level<2)
    return {gold:-(25+item.rarity*12+level*20),id:forgeVariant(base,item.affix||"",level+1).id};
  return null;
}
function forgeTransaction(dungeon,index,action,affix="") {
  if(!Number.isInteger(index)||index<0||index>=dungeon.inventory.bag.length)return false;
  const quote=forgeQuote(dungeon.inventory.bag[index],action,affix);
  if(!quote||dungeon.gold+quote.gold<0)return false;
  dungeon.gold+=quote.gold;
  if(quote.id)dungeon.inventory.bag[index]=quote.id;
  else dungeon.inventory.bag.splice(index,1);
  return true;
}
function openDungeonForge() {
  if(!["sanctuary","merchant"].includes(currentDungeonRoom()?.type)||game.enemies.length)return false;
  game.mode="forge";game.forgeIndex=0;game.forgeAction=0;game.forgeAffix=0;return true;
}
function forgeMenuKey(key) {
  if(game.mode!=="forge")return false;
  const bag=game.dungeon.inventory.bag;
  if(key==="escape"||key==="i"){game.mode="inventory";return true;}
  if(key==="arrowup"||key==="arrowdown"){
    game.forgeIndex=bag.length?(game.forgeIndex+(key==="arrowdown"?1:-1)+bag.length)%bag.length:0;
    game.forgeAffix=0;
  }
  if(key==="arrowleft"||key==="arrowright")game.forgeAction=(game.forgeAction+(key==="arrowright"?1:2))%3;
  if(key==="a")game.forgeAffix=1-game.forgeAffix;
  if(key==="enter"){
    const item=ITEM_BY_ID[bag[game.forgeIndex]],affixes=Object.keys(FORGE_AFFIXES[item?.slot]||{});
    if(forgeTransaction(game.dungeon,game.forgeIndex,["temper","upgrade","dismantle"][game.forgeAction],affixes[game.forgeAffix])){
      game.forgeIndex=Math.max(0,Math.min(game.forgeIndex,bag.length-1));saveDungeonCheckpoint();
    }
  }
  return true;
}
function drawForge(ctx) {
  const d=game.dungeon,item=ITEM_BY_ID[d.inventory.bag[game.forgeIndex]];
  const action=["temper","upgrade","dismantle"][game.forgeAction];
  const affix=Object.keys(FORGE_AFFIXES[item?.slot]||{})[game.forgeAffix];
  const quote=forgeQuote(item?.id,action,affix);
  drawOverlay(ctx,"Spirit forge",["Gold "+d.gold+" · "+(item?.name||"Empty bag"),
    "Item "+(d.inventory.bag.length?game.forgeIndex+1:0)+"/"+d.inventory.bag.length+" · "+(item?describeItemStats(item):""),
    action+(action==="temper"?" · "+(affix||"unavailable"):"")+(quote?" · "+(quote.gold>0?"+":"")+quote.gold+" gold":" · unavailable"),
    "↑↓ item · ←→ action · A affix · Enter confirm · Esc back"],"#e9d5ff");
}
