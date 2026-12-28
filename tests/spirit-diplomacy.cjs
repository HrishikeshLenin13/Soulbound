const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run,key}=createGame();
assert.equal(run('(()=>{const w=createSpiritWar();w.marks[0]=6;return negotiateWarTruce(w,0,1)&&!negotiateWarTruce(w,1,0)&&warTruceActive(w,1,0)&&decodeSpiritWar(JSON.stringify(w)).truces["0:1"]===5})()'),true);
assert.equal(run('(()=>{const w=createSpiritWar();w.marks[0]=3;negotiateWarTruce(w,0,1);for(let i=0;i<5;i++)advanceSpiritWar(w);return !warTruceActive(w,0,1)})()'),true);
key(";");key("a");key("ArrowRight");assert.equal(run("game.warRegion"),1);key("Escape");key("d");assert.equal(run("game.mode"),"spirit-diplomacy");
console.log("Diplomatic costs, symmetric expiry and territory navigation passed.");
