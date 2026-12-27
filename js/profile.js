const PROFILE_KEY = "soulbound-profile-v1";
const PROFILE_VERSION = 2;
const COSMETICS = [
  { name: "Original", unlock: "Available", color: null, requirement: () => true },
  { name: "Verdant", unlock: "Complete the Forgotten Forest", color: "#8ce39c", requirement: p => p.realms.includes(0) },
  { name: "Emberglass", unlock: "Defeat two realm bosses", color: "#ff985a", requirement: p => p.bosses.length >= 2 },
  { name: "Starforged", unlock: "Complete all five realms", color: "#ffe2a0", requirement: p => p.realms.length === 5 },
  { name: "Echo Crown", unlock: "Complete all World Beyond chapters", color: "#efb6ff", requirement: p => p.feats.includes("echo-crown") },
  { name: "Raidglass", unlock: "Defeat a Master spirit raid", color: "#77f1e0", requirement: p => p.feats.includes("master-raider") },
];

const TRAIL_STYLES = [
  { name: "Classic", unlock: "Available", requirement: () => true },
  { name: "Twin arc", unlock: "Defeat a realm boss", requirement: p => p.bosses.length > 0 },
  { name: "Dotted arc", unlock: "Perform a perfect dodge", requirement: p => p.feats.includes("perfect-dodge") },
  { name: "Rift arc", unlock: "Complete a combat challenge", requirement: p => p.feats.includes("challenge-clear") },
];

function readProfile() {
  const empty = { version: PROFILE_VERSION, runs: 0, victories: 0, kills: 0, realms: [], bosses: [], feats: [], cosmetic: 0, trail: 0, realmRecords: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    for (const key of ["runs", "victories", "kills"]) {
      if (Number.isFinite(saved[key]) && saved[key] >= 0) empty[key] = Math.floor(saved[key]);
    }
    for (const key of ["realms", "bosses", "feats"]) {
      if (Array.isArray(saved[key])) {
        const valid = saved[key].filter(value => key === "realms" ?
          Number.isInteger(value) && value >= 0 && value < REALMS.length :
          typeof value === "string" && value.length > 0 && value.length <= 80);
        empty[key] = [...new Set(valid)];
      }
    }
    if (saved.realmRecords && typeof saved.realmRecords === "object") {
      for (const mode of ["classic", "adventure", "endless"]) {
        for (let realm = -1; realm < REALMS.length; realm++) {
          const key = mode + ":" + realm;
          const record = saved.realmRecords[key];
          if (record && Number.isFinite(record.score) && record.score >= 0 && Number.isFinite(record.wave) && record.wave >= 1) {
            empty.realmRecords[key] = {score: Math.floor(record.score), wave: Math.floor(record.wave)};
          }
        }
      }
    }
    if (Number.isInteger(saved.trail) && TRAIL_STYLES[saved.trail]?.requirement(empty)) empty.trail = saved.trail;
    if (Number.isInteger(saved.cosmetic) && COSMETICS[saved.cosmetic]?.requirement(empty)) empty.cosmetic = saved.cosmetic;
  } catch { /* Storage may be unavailable. */ }
  return empty;
}

function saveProfile(profile) {
  try {
    // Keep unknown fields from newer versions when writing recognized progress.
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") || {}; } catch { /* Replace malformed data. */ }
    const version = Number.isInteger(saved.version) && saved.version > PROFILE_VERSION ? saved.version : PROFILE_VERSION;
    const extra = version > PROFILE_VERSION ? saved : {};
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...extra, ...profile, version }));
  } catch { /* Storage may be unavailable. */ }
}

function recordUnique(list, value) {
  if (!list.includes(value)) list.push(value);
}

function cycleCosmetic(profile) {
  for (let step = 1; step <= COSMETICS.length; step++) {
    const index = (profile.cosmetic + step) % COSMETICS.length;
    if (COSMETICS[index].requirement(profile)) {
      profile.cosmetic = index;
      saveProfile(profile);
      return;
    }
  }
}

function selectCosmetic(profile, index) {
  if (!COSMETICS[index] || !COSMETICS[index].requirement(profile)) return false;
  profile.cosmetic = index;
  saveProfile(profile);
  return true;
}

function selectTrail(profile, index) {
  if (!TRAIL_STYLES[index] || !TRAIL_STYLES[index].requirement(profile)) return false;
  profile.trail = index;
  saveProfile(profile);
  return true;
}

function recordRealmResult(profile, mode, realm, score, wave) {
  const key = mode + ":" + realm;
  const previous = profile.realmRecords[key];
  profile.realmRecords[key] = {
    score: Math.max(previous?.score || 0, score),
    wave: Math.max(previous?.wave || 0, wave),
  };
}

function recordFeat(profile, id) {
  if (profile.feats.includes(id)) return false;
  profile.feats.push(id);
  if (typeof queueAchievement === "function") queueAchievement(id);
  return true;
}
