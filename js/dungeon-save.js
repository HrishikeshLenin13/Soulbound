// Checkpoints are written only in safe rooms. A previous valid copy is retained.
const DUNGEON_SAVE_KEY = "soulbound-dungeon-checkpoint";
const DUNGEON_SAVE_BACKUP = DUNGEON_SAVE_KEY + "-backup";
const DUNGEON_SAVE_VERSION = 3;
let restoringDungeon = false;

function checkpointHash(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}

function decodeDungeonSave(raw) {
  try {
    if (!raw) return null;
    const envelope = JSON.parse(raw);
    if (!Number.isInteger(envelope.version) || envelope.version < 1 || envelope.version > DUNGEON_SAVE_VERSION) return null;
    const data = envelope.payload;
    if (!data || checkpointHash(JSON.stringify(data)) !== envelope.checksum) return null;
    if (!Number.isInteger(data.seed) || !Number.isInteger(data.current) || data.current < 0 || data.current >= 16 ||
      !Array.isArray(data.rooms) || data.rooms.length !== 16 || !data.player || !data.inventory ||
      !Array.isArray(data.inventory.bag) || !data.inventory.equipped) return null;
    if (data.inventory.bag.length > BAG_LIMIT || data.inventory.bag.some(id => !ITEM_BY_ID[id])) return null;
    for (const slot of EQUIPMENT_SLOTS) {
      const id = data.inventory.equipped[slot];
      if (id && ITEM_BY_ID[id]?.slot !== slot) return null;
    }
    for (const key of ["health", "maxHealth", "energy", "maxEnergy", "level", "experience", "xpToNext", "speed", "x", "y"]) {
      if (!Number.isFinite(data.player[key]) || data.player[key] < 0) return null;
    }
    if (data.player.maxHealth <= 0 || data.player.maxEnergy <= 0 || data.player.xpToNext <= 0 ||
      data.player.x > 960 || data.player.y > 540 || !BLADE_ORDER.includes(data.player.bladeStage)) return null;
    if (!Array.isArray(data.skills) || data.skills.some(id => !Number.isInteger(id) || !DUNGEON_SKILLS[id])) return null;
    if (envelope.version === 1) {
      data.quests ||= createQuestLog();
      data.shops ||= {};
      data.lootRoll ||= 0;
    }
    if (!data.quests || !data.quests.events || !data.quests.accepted || !Array.isArray(data.quests.claimed)) return null;
    return data;
  } catch { return null; }
}

function readDungeonCheckpoint(storage,key=DUNGEON_SAVE_KEY) {
  try {
    const primary = decodeDungeonSave(storage.getItem(key));
    return primary || decodeDungeonSave(storage.getItem(key+"-backup"));
  } catch { return null; }
}

function writeDungeonCheckpoint(storage, data, key=DUNGEON_SAVE_KEY) {
  try {
    const old = storage.getItem(key);
    if (decodeDungeonSave(old)) storage.setItem(key+"-backup", old);
    const payload = JSON.stringify(data);
    storage.setItem(key, JSON.stringify({
      version: DUNGEON_SAVE_VERSION, payload: JSON.parse(payload), checksum: checkpointHash(payload),
    }));
    return true;
  } catch { return false; }
}

function makeDungeonCheckpoint(completed = false) {
  const d = game.dungeon, p = game.player;
  return {
    seed: d.seed, current: d.current, completed, expedition:game.expedition?{...game.expedition,key:d.expeditionKey}:null, gold: d.gold, lootRoll: d.lootRoll,
    inventory: d.inventory, skills: d.skills, skillPoints: d.skillPoints, quests: d.quests, shops: d.shops || {},
    rooms: d.rooms.map(r => ({discovered: r.discovered, cleared: !!r.cleared, locked: !!r.locked,
      feature: r.feature, drops: r.drops || []})),
    player: {x: p.x, y: p.y, health: p.health, maxHealth: p.maxHealth - (p.gear.health || 0),
      energy: p.energy, maxEnergy: p.maxEnergy, level: p.level, experience: p.experience,
      xpToNext: p.xpToNext, speed: p.speed, bladeStage: p.bladeStage, upgrades: p.upgrades, element: p.element,
      awakening: saveAwakeningState(p), loadout:normalizeWorldLoadout(p.loadout)},
    score: game.score, rewardedLevel: game.rewardedLevel, buildHistory: game.buildHistory,
  };
}

function saveDungeonCheckpoint(completed = false) {
  if (restoringDungeon || !game.dungeon) return false;
  const room = currentDungeonRoom();
  if (!completed && (room.locked || game.enemies.length || game.mode === "gameover")) return false;
  let saved = false;
  try { saved = writeDungeonCheckpoint(localStorage, makeDungeonCheckpoint(completed),game.expedition?EXPEDITION_KEY:DUNGEON_SAVE_KEY); } catch { return false; }
  if (saved) {if(game.expedition)game.hasExpeditionSave=!completed;else game.hasDungeonSave = !completed;}
  return saved;
}

function restoreDungeonCheckpoint(expedition=false) {
  let data;
  try { data = readDungeonCheckpoint(localStorage,expedition?EXPEDITION_KEY:DUNGEON_SAVE_KEY); } catch { return false; }
  if (!data || data.completed) return false;
  restoringDungeon = true;
  try {
    if(expedition&&(!data.expedition||!Number.isInteger(data.expedition.seed)||
      ![0,1,2].includes(data.expedition.floor)||!["tree","loops"].includes(data.expedition.algorithm)))return false;
    game.expedition=expedition?{seed:data.expedition.seed>>>0,floor:data.expedition.floor,algorithm:data.expedition.algorithm}:null;
    game.runType = "dungeon";
    resetRun(data.seed);
    const d = game.dungeon;
    if(expedition)d.expeditionKey=!!data.expedition.key;
    d.current = data.current; d.gold = Math.max(0, Number(data.gold) || 0);
    d.lootRoll = Math.max(0, Number(data.lootRoll) || 0);
    d.inventory = data.inventory; d.skills = [...new Set(data.skills)];
    d.skillPoints = Math.max(0, Math.floor(Number(data.skillPoints) || 0));
    d.quests = data.quests; d.shops = data.shops || {};
    d.rooms.forEach((room, i) => {
      const saved = data.rooms[i];
      if (!saved || typeof saved !== "object") return;
      room.discovered = !!saved.discovered; room.cleared = !!saved.cleared; room.locked = !!saved.locked;
      if (saved.feature && Number.isFinite(saved.feature.progress) && Number.isFinite(saved.feature.timer)) {
        room.feature = {...room.feature, ...saved.feature};
      }
      room.drops = Array.isArray(saved.drops) ? saved.drops.filter(drop =>
        ITEM_BY_ID[drop.id] && Number.isFinite(drop.x) && Number.isFinite(drop.y)) : [];
    });
    // Safe checkpoints never restore an active encounter.
    const room = currentDungeonRoom();
    room.locked = false; game.enemies = []; game.projectiles = []; game.zones = []; game.bossActive = false;
    const p = game.player, saved = data.player;
    p.awakening = restoreAwakeningState(saved.awakening, saved.level);
    p.loadout=normalizeWorldLoadout(saved.loadout);
    for (const key of ["x", "y", "health", "maxHealth", "energy", "maxEnergy", "level", "experience", "xpToNext", "speed", "bladeStage"]) p[key] = saved[key];
    p.upgrades = Object.fromEntries(Object.entries(saved.upgrades || {}).filter(([key, value]) =>
      typeof key === "string" && Number.isFinite(value) && value >= 0));
    p.element = ["ember", "frost", "storm"].includes(saved.element) ? saved.element : null;
    p.skillBonuses = skillBonuses(d.skills);
    applyDungeonEquipment(p, d.inventory);
    p.invulnTimer = 1; p.unlockedBladeIndex = p.getUnlockedBladeIndex();
    game.wave = d.current + 1; game.score = Math.max(0, Number(data.score) || 0);
    // Preserve pending blessings without awarding previously chosen ones again.
    game.rewardedLevel = Math.max(1, Math.min(p.level, Math.floor(Number(data.rewardedLevel) || p.level)));
    game.buildHistory = Array.isArray(data.buildHistory) ? data.buildHistory.filter(x => typeof x === "string") : [];
    game.mode = "playing"; game.bannerText = "Checkpoint restored"; game.bannerTime = 1.4;
    updateDungeonCamera(0, true);
    return true;
  } finally { restoringDungeon = false; }
}

function hasDungeonCheckpoint() {
  try { const data = readDungeonCheckpoint(localStorage); return !!data && !data.completed; } catch { return false; }
}
