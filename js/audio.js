let audioContext = null;
const settingsKey = "soulbound-settings";
function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) || "{}");
    return { volume: Number.isFinite(saved.volume) ? Math.max(0, Math.min(1, saved.volume)) : 0.65, shake: saved.shake !== false, reducedMotion: saved.reducedMotion === true };
  } catch {
    return { volume: 0.65, shake: true, reducedMotion: false };
  }
}
const settings = readSettings();
function saveSettings() {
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

function playTone(frequency, duration, type = "sine", gainValue = 0.04, slideTo = null) {
  if (settings.volume === 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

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
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

function playSwingSound() {
  playTone(420, 0.08, "triangle", 0.03, 180);
}

function playHitSound() {
  playTone(180, 0.07, "square", 0.025, 90);
}

function playKillSound() {
  playTone(520, 0.12, "sine", 0.04, 880);
}

function playDashSound() {
  playTone(260, 0.1, "sawtooth", 0.02, 640);
}

function playBlastSound() {
  playTone(700, 0.14, "sine", 0.035, 220);
}

function playHurtSound() {
  playTone(140, 0.16, "square", 0.03, 70);
}

function playTransformSound() {
  playTone(330, 0.18, "triangle", 0.04, 660);
}
