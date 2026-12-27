const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const g=createGame(4);
assert.equal(g.run(`(() => {
  selectAwakening("stormbreaker"); game.runType="classic"; resetRun(4);
  for(let i=0;i<25;i++)recordAwakeningEvent("hit","stormbreaker");
  for(let i=0;i<6;i++)recordAwakeningEvent("chain","stormbreaker");
  const d=game.mastery;
  if(!d.claimed.stormbreaker.includes(0)||!d.claimed.stormbreaker.includes(4))return false;
  const n=d.claimed.stormbreaker.length;recordAwakeningEvent("chain","stormbreaker");
  if(d.claimed.stormbreaker.length!==n)return false;
  d.cosmetics.stormbreaker=1;saveAwakeningMastery(d);
  return readAwakeningMastery().selected==="stormbreaker";
})()`),true);
assert.equal(g.run(`(() => {
  game.runType="dungeon"; resetRun(42);
  const p=game.player;p.level=6;p.energy=100;
  activateAwakening(p);activateAwakening(p,true);
  p.awakening.remaining=3;p.awakening.chargeCooldown=.7;
  saveDungeonCheckpoint();returnToTitle();
  if(!restoreDungeonCheckpoint())return false;
  return game.player.awakening.id==="stormbreaker" && game.player.awakening.form===2 &&
    game.player.awakening.remaining===3 && game.player.awakening.chargeCooldown===.7;
})()`),true);
g.storage.set("soulbound-awakening-mastery",JSON.stringify({weapons:{"eclipse-fang":{hit:25}},selected:"eclipse-fang"}));
assert.equal(g.run('readAwakeningMastery().claimed["eclipse-fang"].includes(0)'),true);
const future=JSON.stringify({version:999,selected:"stormbreaker"});
g.storage.set("soulbound-awakening-mastery",future);
assert.equal(g.run("(readAwakeningMastery(),saveAwakeningMastery(emptyAwakeningMastery()))"),false);
assert.equal(g.storage.get("soulbound-awakening-mastery"),future);
console.log("Mastery milestones, migration and awakening checkpoint restoration passed.");
