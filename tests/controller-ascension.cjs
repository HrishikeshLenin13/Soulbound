const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame();
assert.equal(run(`(()=>{
  const press=i=>navigateControllerMenu(Object.assign(Array(16).fill(false),{[i]:true}),Array(16).fill(false));
  press(2);if(game.mode!=="expedition-setup")return false;
  press(15);if(game.expeditionSetup.algorithm!=="loops")return false;
  press(1);press(5);if(game.mode!=="raid-setup")return false;
  press(2);if(!game.raidSetup.modifier)return false;
  press(1);game.mode="world-journal";press(3);
  return game.journalFilter===1;
})()`),true);
console.log("Controller navigation covers expedition, raids and journal filters.");
