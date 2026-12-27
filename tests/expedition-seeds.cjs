// Extended generation check. Run explicitly: node tests/expedition-seeds.cjs 2000
const assert = require("node:assert/strict");
const {createGame} = require("./harness.cjs");
const {run} = createGame();
const count = Number(process.argv[2] || 2000);
for (let seed=0; seed<count; seed++) {
  const result=JSON.parse(run(`JSON.stringify((()=>{
    const d=createExpeditionFloor(${seed},${seed%3},"${seed%2?"loops":"tree"}");
    const puzzle=d.rooms.find(r=>r.type==="puzzle");
    const seen=new Set([0]),queue=[0];
    for(let i=0;i<queue.length;i++)for(const n of Object.values(d.rooms[queue[i]].doors)){
      if(n!==d.final&&n!==d.secretRoom&&!seen.has(n)){seen.add(n);queue.push(n);}
    }
    return {puzzle:!!puzzle&&seen.has(puzzle.id),secret:d.secretRoom>=0,
      links:d.rooms.every(r=>DUNGEON_DIRECTIONS.every(dir=>r.doors[dir.name]===undefined||
        d.rooms[r.doors[dir.name]].doors[dir.opposite]===r.id)),
      tiles:d.rooms.every(r=>dungeonFloorConnected(r.tiles)),final:d.rooms[d.final].type==="boss"};
  })())`));
  for(const [property,ok] of Object.entries(result)) assert.ok(ok, `seed ${seed}: ${property}`);
}
console.log("Validated "+count+" expedition seeds across both algorithms and all floors.");
