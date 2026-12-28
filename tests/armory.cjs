const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {createGame}=require("./harness.cjs");
const {run,key}=createGame(62);
run(fs.readFileSync(path.join(__dirname,"../assets/weapons/manifest.js"),"utf8").replace("const WEAPON_ART","var WEAPON_ART"));
for(const id of ["crimson-sovereign","celestial-verdict"]){
  for(const form of ["sealed","awakened","ultimate"]){
    const spec=run(`WEAPON_ART["${id}"].${form}`);
    const data=fs.readFileSync(path.join(__dirname,"..",spec.src));
    assert.equal(data.toString("hex",0,8),"89504e470d0a1a0a");
    assert.ok(data.readUInt32BE(20)>data.readUInt32BE(16));
    assert.equal(spec.vertical,true);assert.equal(spec.angle,Math.PI/2);
  }
}
assert.equal(run('armoryStats(AWAKENING_BY_ID["crimson-sovereign"],0).damage'),25);
assert.equal(run('armoryStats(AWAKENING_BY_ID["celestial-verdict"],2).reach'),107);
assert.equal(run('AWAKENING_PATHS.every(p=>[0,1,2].every(f=>Object.values(armoryStats(p,f)).every(Number.isFinite)))'),true);
key("F1");assert.equal(run("game.tutorial.step"),0);
run('keys.d=true;for(let i=0;i<30;i++)updatePlaying(1/60);keys.d=false');
assert.equal(run("game.tutorial.step"),1);
run('const dummy=game.enemies[0];dummy.takeHit(1);updatePlaying(1/60)');
assert.equal(run("game.tutorial.step"),2);
run('game.player.aimAngle=Math.atan2(dummy.y-game.player.y,dummy.x-game.player.x);startGuard(game.player);game.player.takeDamage(8,"test",dummy);updatePlaying(1/60)');
assert.equal(run("game.tutorial.step"),3);
key(" ");run("updatePlaying(1/60)");
assert.equal(run("game.mode"),"upgrade");key("1");
assert.equal(run("game.tutorial.step"),5);key("e");run("updatePlaying(1/60)");
assert.equal(run("game.mode"),"tutorial-complete");
key("Escape");assert.equal(run("game.mode"),"title");
key("Enter");key("F1");assert.equal(run("game.mode"),"controls");
key("Escape");assert.equal(run("game.mode"),"playing");
console.log("Original PNGs, form statistics, tutorial actions and controls reference passed.");
run('returnToTitle();game.runType="training";resetRun(62);updatePlaying(1/60)');
assert.equal(run("game.mode"),"playing");
assert.equal(run("game.rewardedLevel"),8);
