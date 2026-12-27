const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame();
assert.equal(run('validateWorldData().length'),0);
assert.equal(run('validateWorldData(WORLD_REGIONS.map((r,i)=>i===1?{...r,id:WORLD_REGIONS[0].id,links:[99]}:r)).length>0'),true);
console.log("World content validation rejects duplicate IDs and invalid links.");
