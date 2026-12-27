const PROFILE_KEY = "soulbound-profile-v1";
const COSMETICS = [
  { name: "Original", color: null, requirement: () => true },
  { name: "Verdant", color: "#8ce39c", requirement: p => p.realms.includes(0) },
  { name: "Emberglass", color: "#ff985a", requirement: p => p.bosses.length >= 2 },
  { name: "Starforged", color: "#ffe2a0", requirement: p => p.realms.length === 5 },
];

function readProfile() {
  const empty = { runs: 0, victories: 0, kills: 0, realms: [], bosses: [], feats: [], cosmetic: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    for (const key of ["runs", "victories", "kills"]) {
      if (Number.isFinite(saved[key]) && saved[key] >= 0) empty[key] = saved[key];
    }
    for (const key of ["realms", "bosses", "feats"]) {
      if (Array.isArray(saved[key])) empty[key] = [...new Set(saved[key])];
    }
    if (Number.isInteger(saved.cosmetic) && COSMETICS[saved.cosmetic]?.requirement(empty)) empty.cosmetic = saved.cosmetic;
  } catch { /* Storage may be unavailable. */ }
  return empty;
}

function saveProfile(profile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* Storage may be unavailable. */ }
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
