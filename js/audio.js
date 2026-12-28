let audioContext = null;
const MAX_SOUND_VOICES = 12;
const soundVoices = [];

function releaseVoice(voice) {
  const index = soundVoices.indexOf(voice);
  if (index >= 0) soundVoices.splice(index, 1);
  voice.oscillator.disconnect();
  voice.gain.disconnect();
}
const settingsKey = "soulbound-settings";
function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) || "{}");
    return { volume: Number.isFinite(saved.volume) ? Math.max(0, Math.min(1, saved.volume)) : 0.65, shake: saved.shake !== false, reducedMotion: saved.reducedMotion === true, notifications: saved.notifications === true, musicMuted: saved.musicMuted === true, effectsMuted: saved.effectsMuted === true, ambience: Number.isFinite(saved.ambience) ? Math.max(0, Math.min(1, saved.ambience)) : 0.25 };
  } catch {
    return { volume: 0.65, shake: true, reducedMotion: false, notifications: false, musicMuted: false, effectsMuted: false, ambience: 0.25 };
  }
}
const settings = readSettings();
function applyMotionPreference() {
  if(typeof document!=="undefined"&&document.documentElement?.dataset)
    document.documentElement.dataset.reducedMotion=String(settings.reducedMotion);
}
applyMotionPreference();
function saveSettings() {
  applyMotionPreference();
  try { localStorage.setItem(settingsKey, JSON.stringify(settings)); } catch { /* Storage may be disabled. */ }
}

function getAudioContext() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioContext = new AudioCtx();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

function playTone(frequency, duration, type = "sine", gainValue = 0.04, slideTo = null, priority = 1) {
  if (settings.volume === 0 || settings.effectsMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (soundVoices.length >= MAX_SOUND_VOICES) {
    const lowest = soundVoices.reduce((a, b) => a.priority <= b.priority ? a : b);
    if (lowest.priority >= priority) return;
    lowest.oscillator.stop();
    lowest.oscillator.onended = null;
    releaseVoice(lowest);
  }
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
  if (slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  }
  gain.gain.setValueAtTime(gainValue * settings.volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  const voice = { oscillator, gain, priority };
  soundVoices.push(voice);
  oscillator.onended = () => releaseVoice(voice);
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

function playSwingSound(chain = 1) {
  playTone(380 + chain * 45, 0.07 + chain * 0.015, "triangle", 0.03, 150);
}

function playHitSound() {
  playTone(180, 0.07, "square", 0.025, 90);
}

function playKillSound() {
  playTone(520, 0.12, "sine", 0.04, 880, 2);
}

function playDashSound() {
  playTone(260, 0.1, "sawtooth", 0.02, 640);
}

function playBlastSound() {
  playTone(700, 0.14, "sine", 0.035, 220);
}

function playHurtSound() {
  playTone(140, 0.16, "square", 0.03, 70, 3);
}

function playTransformSound() {
  playTone(330, 0.18, "triangle", 0.04, 660);
}

let ambienceNodes = null;
let ambienceRealm = -2;

function updateAmbience(playing, realmIndex) {
  if (!playing || settings.ambience <= 0 || settings.musicMuted) {
    if (ambienceNodes) {
      for (const node of ambienceNodes) { node.osc.stop(); node.osc.disconnect(); node.gain.disconnect(); }
      ambienceNodes = null;
    }
    return;
  }
  if (ambienceNodes && ambienceRealm === realmIndex) return;
  if (ambienceNodes) updateAmbience(false, realmIndex);
  const ctx = getAudioContext();
  if (!ctx) return;
  const pitches = [110, 82.4, 146.8, 98, 164.8];
  const worldPitches = [73.4, 87.3, 130.8, 98, 155.6, 116.5, 92.5, 174.6];
  const pitch = (realmIndex>=10?worldPitches[realmIndex-10]:pitches[realmIndex]) || 110;
  ambienceNodes = [pitch, pitch * 1.5].map(frequency => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.value = settings.ambience * 0.012;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    return { osc, gain };
  });
  ambienceRealm = realmIndex;
}

function playBossCue(phase) {
  playTone(140 + phase * 45, 0.22, "triangle", 0.035, 90, 2);
}

function stopSoundVoices() {
  for (const voice of [...soundVoices]) {
    voice.oscillator.onended = null;
    voice.oscillator.stop();
    releaseVoice(voice);
  }
}

// Short war cues use the same effects volume and bounded voice pool.
function playWarCue(kind) {
  const cues={
    capture:[520,.16,"sine",.035,780,2],
    warning:[190,.22,"triangle",.035,125,3],
    forge:[420,.13,"triangle",.03,630,2],
    victory:[620,.24,"sine",.04,940,3]
  };
  if(cues[kind])playTone(...cues[kind]);
}
