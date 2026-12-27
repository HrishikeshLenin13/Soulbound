const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run,key}=createGame(5);
assert.equal(run(`(() => {
  const p=new Player(200,200),range=p.swordRange,duration=p.swingDuration;
  p.loadout={modifier:"reach",blast:"lance",branch:"tempo"};p.applyBladeStats();
  if(Math.abs(p.swordRange-range*1.12)>1e-6||Math.abs(p.swingDuration-duration*1.12)>1e-6)return false;
  p.energy=100;const shots=[];castEnergyBlast(p,300,200,shots);
  if(shots.length!==1||p.energy!==100-p.blastCost)return false;
  p.awakening=createAwakeningState("stormbreaker");p.level=6;p.energy=100;
  activateAwakening(p);if(p.awakening.remaining!==15)return false;
  endAwakening(p);if(p.awakening.cooldown!==22)return false;
  return normalizeWorldLoadout({modifier:"bad"}).modifier==="balanced";
})()`),true);
assert.equal(run(`(() => {
  game.runType="dungeon";resetRun(7);const p=game.player;
  p.loadout={modifier:"swift",blast:"scatter",branch:"force"};p.applyBladeStats();
  saveDungeonCheckpoint();returnToTitle();restoreDungeonCheckpoint();
  return game.player.loadout.modifier==="swift"&&game.player.loadout.blast==="scatter";
})()`),true);
assert.equal(run(`(() => {
  const p=game.player;p.aimAngle=0;p.energy=20;p.swing=null;keys.g=true;
  const front=worldDirectionalBlock(p,{x:p.x+20,y:p.y},20);
  const rear=worldDirectionalBlock(p,{x:p.x-20,y:p.y},20);
  keys.g=false;return front===11&&rear===20&&p.energy===14;
})()`),true);
run("returnToTitle()");key("i");assert.equal(run("game.mode"),"world-loadout");
key("ArrowRight");assert.equal(run("game.worldProgress.loadout.modifier"),"reach");
console.log("Loadout tradeoffs, form branches, checkpoints and directional blocking passed.");
