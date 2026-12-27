const assert = require("node:assert/strict");
const { createGame } = require("./harness.cjs");
const { run } = createGame();
assert.equal(run(`(() => {
  const param = {value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}};
  const node = () => ({frequency: {...param}, gain: {...param}, connect() {}, disconnect() {}, start() {}, stop() {}});
  window.AudioContext = class {
    constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; }
    createOscillator() { return node(); }
    createGain() { return node(); }
  };
  for (let i = 0; i < 30; i++) playHitSound();
  const before = soundVoices.length;
  playHurtSound();
  const critical = soundVoices.some(voice => voice.priority === 3);
  soundVoices[0].oscillator.onended();
  return before === MAX_SOUND_VOICES && critical && soundVoices.length === MAX_SOUND_VOICES - 1;
})()`), true);
console.log("Audio voice priority checks passed.");
