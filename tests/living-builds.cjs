const assert=require("node:assert/strict");
const {run,key}=require("./harness.cjs").createGame(19);
assert.equal(run('resolveModifier(10,[2,3],[2],0,25)'),25);
assert.equal(run(`(()=>{
  resetRun(19);const p=game.player;p.gear={crit:.1,armor:.1,blast:.2};p.skillBonuses={speed:.04};
  p.upgrades={precision:1,armor:1,swift:1,economy:1,frost:1};p.applyBladeStats();
  return p.buildSynergies.crit===.02&&p.buildSynergies.armor===.02&&p.buildSynergies.cost===2&&p.buildSynergies.frost===.05;
})()`),true);
assert.equal(run(`(()=>{
  const p=game.player,before=JSON.stringify(p.upgrades),power=UPGRADE_OPTIONS.find(x=>x.id==="power");
  const d=previewUpgrade(p,power);
  return d.damage===4&&JSON.stringify(p.upgrades)===before;
})()`),true);
key("v");assert.equal(run("game.mode"),"build-summary");key("Escape");assert.equal(run("game.mode"),"playing");
console.log("Modifier caps, synergies, non-mutating previews and build summary passed.");
