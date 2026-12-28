const assert=require("node:assert/strict");
const {run}=require("./harness.cjs").createGame();
assert.equal(run('(()=>{const tones=[];const original=playTone;playTone=(...args)=>tones.push(args);try{for(const cue of ["capture","warning","forge","victory","unknown"])playWarCue(cue);return tones.length===4&&tones.every(t=>t[0]>0&&t[1]>0)}finally{playTone=original}})()'),true);
console.log("War audio cues use the shared effects synthesizer.");
