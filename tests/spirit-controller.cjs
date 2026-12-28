const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run}=createGame();
const poll=buttons=>run(`updateController({getGamepads:()=>[{index:0,connected:true,mapping:"standard",
  axes:[0,0,0,0],buttons:${JSON.stringify(buttons)}.map(pressed=>({pressed}))}]})`);
poll([]);poll([false,false,false,false,false,false,true,true]);
assert.equal(run("game.mode"),"spirit-war");
poll([]);poll([false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,true]);
assert.equal(run("controller.selection"),1);
run("game.mode='playing';startSpiritMission(0,2,'defend',null,true)");
poll([]);poll([false,false,false,false,true]);
assert.equal(run("game.worldRun.battlefield.points.some(p=>p.active)"),false);
poll([]);poll([false,false,false,false,false,false,false,false,false,false,false,false,false,true]);
assert.equal(run("game.worldRun.battlefield.order"),1);
console.log("War controller entry, menu navigation and squad commands passed.");
