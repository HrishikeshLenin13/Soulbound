// Imports are validated and previewed before the active war save is replaced.
function parseWarImport(text) {
  if(typeof text!=="string"||text.length>1000000)return null;
  return decodeSpiritWar(text);
}
function exportWarSave() {
  const blob=new Blob([JSON.stringify(game.spirit,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download="soulbound-spirit-war.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function chooseWarImport() {
  const input=document.getElementById("war-save-file");
  if(input){input.value="";input.click();}
}
async function readWarImportFile(file) {
  game.warImportPending=null;
  if(!file||file.size>1000000){game.warNotice="File too large or missing";return false;}
  try{
    const parsed=parseWarImport(await file.text());
    if(!parsed){game.warNotice="Invalid Spirit War save";return false;}
    game.warImportPending=parsed;game.mode="spirit-import";return true;
  }catch{game.warNotice="Could not read file";return false;}
}
function spiritSaveKey(key) {
  if(game.mode==="spirit-war"&&key==="s"){game.mode="spirit-save";game.warNotice="";return true;}
  if(game.mode==="spirit-import"){
    if(key==="escape"){game.warImportPending=null;game.mode="spirit-save";}
    if(key==="enter"&&game.warImportPending){
      const candidate=game.warImportPending;
      if(saveSpiritWar(candidate)){game.spirit=candidate;game.warNotice="War save imported";}
      else game.warNotice="Storage unavailable";
      game.warImportPending=null;game.mode="spirit-save";
    }
    return true;
  }
  if(game.mode!=="spirit-save")return false;
  if(key==="escape")game.mode="spirit-war";
  if(key==="e")exportWarSave();
  if(key==="i")chooseWarImport();
  return true;
}
function drawSpiritSave(ctx) {
  const pending=game.mode==="spirit-import",w=pending?game.warImportPending:game.spirit;
  drawOverlay(ctx,pending?"Confirm war save import":"Spirit War save",
    pending?["Turn "+w.turn+" · "+w.records.wins+" victories","Enter · replace current war save","Esc · cancel"]:
      ["E · export JSON","I · import JSON","Only Spirit War progress is affected.",game.warNotice||"Esc · command board"],"#e7c6ff");
}
document.addEventListener("DOMContentLoaded",()=>{
  const input=document.getElementById("war-save-file");
  input?.addEventListener("change",()=>{if(input.files?.[0])readWarImportFile(input.files[0]);});
});
