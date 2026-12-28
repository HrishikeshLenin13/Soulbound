const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run}=createGame(7);
function check(s){assert.equal(run(s),true,s);}
check('WAR_FACTIONS.length===4 && WAR_FACTIONS.every((f,i)=>warRelation(i,f.ally)==="allied")');
check('warRank(2)===0 && warRank(7)===2 && warRank(40)===4');
check('JSON.stringify(advanceSpiritWar(createSpiritWar(5)))===JSON.stringify(advanceSpiritWar(createSpiritWar(5)))');
check('(()=>{const w=createSpiritWar();for(let i=0;i<500;i++){advanceSpiritWar(w);if(!WAR_FACTIONS.every((f,j)=>w.owners[f.home]===j))return false;}return true})()');
check('(()=>{const w=createSpiritWar(),m=warMissions(w,0)[0];return resolveWarMission(w,0,m,true)&&w.reputation[0]===4&&w.marks[0]===3&&w.turn===1})()');
check('(()=>{const w=createSpiritWar();return !resolveWarMission(w,0,{region:2,type:"liberate"},true)&&w.turn===0})()');
check('(()=>{const w=createSpiritWar();w.owners[2]=3;return decodeSpiritWar(JSON.stringify(w)).owners[2]===0})()');
check('decodeSpiritWar("broken")===null');
console.log("Spirit War factions, deterministic turns, ownership and save validation passed.");
