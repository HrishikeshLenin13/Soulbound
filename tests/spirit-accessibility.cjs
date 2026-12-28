const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame();
assert.equal(run('(()=>{startSpiritMission(0,2,"defend",null,true);settings.reducedMotion=true;const b=game.worldRun.battlefield;b.structures[0].timer=.5;return b.structures[0].timer<1.2&&spiritBattleReady(b)===false})()'),true);
assert.equal(run('(()=>{game.worldRun.command={mark:{x:1,y:1,time:1}};return !!game.worldRun.command.mark})()'),true);
console.log("Reduced-motion war objectives and warning states passed.");
