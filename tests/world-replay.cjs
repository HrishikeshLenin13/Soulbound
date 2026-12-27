const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
for(const mode of ["classic","world"])for(const seed of [1,17,93]){
  const {run,key,release}=createGame(seed);
  run(`game.runType="classic";game.mastery.selected="stormbreaker";`);
  if(mode==="world")run("startWorldChapter(0,1)");
  else run(`resetRun(${seed});`);
  for(let i=0;i<1800;i++){
    if(run("game.mode")==="upgrade")key("1");
    if(run("game.mode")!=="playing")break;
    if(i===10)key("d");
    if(i===80)key("q");
    if(i===120)release("d");
    if(i===150)key(" ");
    if(i===220)key("g");
    run(`{const e=game.enemies.find(e=>e.alive);
      mouse.x=e?e.x:350.123;mouse.y=e?e.y:140.456;mouse.down=true;
      captureReplayTick();updatePlaying(1/120);}`);
  }
  const hash=run("replayStateHash()");
  assert.equal(run("finishReplayCapture(false)"),true);
  assert.equal(run("startReplayPlayback(readReplay())"),true);
  run("while(stepReplayPlayback()){}");
  assert.equal(run("replayStateHash()"),hash,mode+" seed "+seed);
}
console.log("Tick-indexed replay reproduced six seeded combat states.");
