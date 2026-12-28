const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run,key}=createGame();
assert.equal(run('AWAKENING_PATHS.every(p=>WAR_TECHNIQUES[p.id]?.length===4)'),true);
assert.equal(run('(()=>{const w=createSpiritWar(),id=AWAKENING_PATHS[0].id;return !selectWarBranch(w,id,1)&&(w.mastery[id].finishers=3,selectWarBranch(w,id,1))&&decodeSpiritWar(JSON.stringify(w)).mastery[id].branch===1})()'),true);
key(";");key("t");assert.equal(run("game.mode"),"spirit-mastery");key("Escape");
run("startSpiritMission(0,2,'defend');game.player.awakening.id=AWAKENING_PATHS[0].id;game.player.awakening.form=1;game.player.energy=0;const m=game.spirit.mastery[AWAKENING_PATHS[0].id];m.finishers=3;m.branch=1;const hit={angle:0,finisher:true};warTechniqueOnHit(hit,game.enemies[0],game.player,worldState());warTechniqueOnHit(hit,game.enemies[0],game.player,worldState())");
assert.equal(run("game.player.energy"),4);
console.log("War mastery unlocks, branch persistence and single-proc techniques passed.");
