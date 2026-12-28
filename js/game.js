const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");
configureCanvasResolution(canvas, ctx, window.devicePixelRatio);
window.addEventListener("resize", () => configureCanvasResolution(canvas, ctx, window.devicePixelRatio));

const HIGH_SCORE_KEY = "soulbound-highscore";
const CHALLENGE_SCORE_KEY = "soulbound-challenge-highscore";
const FINAL_WAVE = 7;
const BOSS_WAVES = [3, 5, 7];

const keys = {};
const mouse = {
  x: GAME_WIDTH / 2,
  y: GAME_HEIGHT / 2,
  down: false,
  charging: false,
  attackBuffer: 0,
  screenX: null,
  screenY: null,
};

function readHighScore(key = HIGH_SCORE_KEY) {
  try {
    const score = Number(localStorage.getItem(key));
    return Number.isFinite(score) && score > 0 ? score : 0;
  } catch {
    return 0;
  }
}

const game = {
  mode: "title",
  profile: readProfile(),
  mastery: readAwakeningMastery(),
  worldProgress: readWorldProgress(),
  spirit: readSpiritWar(),
  warFaction:0,warRow:0,warMission:0,
  worldRun: null,
  masteryNotice: "", masteryNoticeTime: 0,
  challenge: false,
  runType: "classic",
  realmIndex: -1,
  dungeon: null,
  dungeonSeed: null,
  hasDungeonSave: hasDungeonCheckpoint(),
  hasExpeditionSave: !!readDungeonCheckpointSafeExpedition(),
  expedition:null,
  serviceNpc: 0,
  serviceSelection: 0,
  serviceReturn: "playing",
  skillSelection: 0,
  skillReturn: "playing",
  inventoryIndex: 0,
  inventoryReturn: "playing",
  hazard: null,
  objective: null,
  objectiveUsed: false,
  zones: [],
  hazardTimer: 4,
  achievements: readAchievements(),
  wave: 1,
  score: 0,
  highScore: readHighScore(),
  player: new Player(GAME_WIDTH / 2, GAME_HEIGHT / 2),
  enemies: [],
  projectiles: [],
  particles: [],
  floaters: [],
  bannerText: "",
  bannerTime: 0,
  intermission: 0,
  bossActive: false,
  choices: [],
  buildHistory: [],
  showSummary: false,
  cosmeticSelection: 0,
  trailSelection: 0,
  cosmeticCategory: 0,
  recordMode: 0,
  recordRealm: 0,
  combo: 0,
  comboTimer: 0,
  shards: [],
};

function readDungeonCheckpointSafeExpedition() {
  try {const data=readDungeonCheckpoint(localStorage,EXPEDITION_KEY);return data&&!data.completed?data:null;}catch{return null;}
}
function unlockAchievement(id) {
  if (game.achievements.includes(id)) return;
  game.achievements.push(id);
  queueAchievement(id);
  try { localStorage.setItem("soulbound-achievements", JSON.stringify(game.achievements)); } catch { /* Storage may be disabled. */ }
}

function readAchievements() {
  try {
    const saved = JSON.parse(localStorage.getItem("soulbound-achievements") || "[]");
    return Array.isArray(saved) ? saved.filter(id => ["chain", "warden"].includes(id)) : [];
  } catch {
    return [];
  }
}

function scoreKey() {
  if (game.expedition) return "soulbound-expedition-highscore";
  if (game.runType==="world"&&game.worldRun) {
    const r=game.worldRun;
    const suffix=r.kind==="challenge"?"challenge-"+r.challengeType:
      r.kind==="raid"?(r.practice?"raid-practice":"raid"):r.kind;
    return "soulbound-world-"+suffix+"-highscore";
  }
  if (game.runType !== "classic") return "soulbound-" + game.runType + (game.challenge ? "-challenge" : "") + "-highscore";
  return game.challenge ? CHALLENGE_SCORE_KEY : HIGH_SCORE_KEY;
}

function persistHighScore() {
  if (Number.isFinite(game.score) && game.score > game.highScore) {
    game.highScore = game.score;
    try { localStorage.setItem(scoreKey(), String(game.highScore)); } catch { /* Storage may be disabled. */ }
  }
}

function syncHighScore() {
  persistHighScore();
}

const world = {
  canvas,
  get enemies() { return game.enemies; },
  get zones() { return game.zones; },
  get particles() { return game.particles; },
  get projectiles() { return game.projectiles; },
  get floaters() { return game.floaters; },
  get shards() { return game.shards; },
  get combo() { return game.combo; },
  set combo(value) { game.combo = value; },
  get comboTimer() { return game.comboTimer; },
  set comboTimer(value) { game.comboTimer = value; },
  get score() { return game.score; },
  set score(value) { game.score = value; },
};

function worldState() {
  return world;
}

// Compact arrays in place to avoid allocating several arrays each simulation step.
function removeExpired(list, field) {
  let next = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i][field] > 0) list[next++] = list[i];
    else if (field === "lifetime") releaseParticle(list[i]);
  }
  list.length = next;
}

function resetRun(seed = null) {
  seed=beginReplayCapture(seed);
  resetRunRandom(seed);
  game.highScore=readHighScore(scoreKey());
  game.dungeon = null;
  game.training = null;
  game.trial = null;
  game.dungeonSeed = seed;
  game.mode = "playing";
  mouse.attackBuffer = 0;
  game.wave = 1;
  game.realmIndex = -1;
  game.hazard = null;
  game.objective = null;
  game.objectiveUsed = false;
  game.zones = [];
  game.hazardTimer = 4;
  game.score = 0;
  game.buildHistory = [];
  game.showSummary = false;
  game.player = new Player(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  game.player.loadout = normalizeWorldLoadout(game.worldProgress.loadout);
  if(game.worldRun?.kind==="challenge"&&game.worldRun.challengeType===2)
    game.player.loadout={modifier:"swift",blast:"standard",branch:"force"};
  game.player.awakening = createAwakeningState(game.mastery.selected);
  game.player.awakening.cosmetic = game.mastery.cosmetics[game.mastery.selected] || 0;
  if (activeAwakening(game.player)) {
    game.player.bladeStage = BLADE_ORDER[game.player.getUnlockedBladeIndex()];
    game.player.applyBladeStats();
  }
  if (game.runType === "world" && game.worldRun?.kind === "campaign") {
    game.player.maxHealth += Math.min(12, game.worldProgress.completed.length);
    game.player.health = game.player.maxHealth;
    const npc=WORLD_CHAPTERS[game.worldRun.chapter].npc;
    if(worldReputation(game.worldProgress,npc)>=2)game.player.gainEnergy(10);
  }
  if(game.runType==="world"&&game.worldRun?.kind!=="campaign"){
    game.player.level=8;game.player.bladeStage="Eternal Blade";game.player.unlockedBladeIndex=3;
    game.player.energy=game.player.maxEnergy;game.player.applyBladeStats();
  }
  game.player.cosmeticColor = COSMETICS[game.profile.cosmetic].color;
  game.player.trailStyle = game.profile.trail;
  game.player.applyBladeStats();
  game.enemies = [];
  game.projectiles = [];
  for (const particle of game.particles) releaseParticle(particle);
  game.particles = [];
  game.floaters = [];
  game.shards = [];
  game.combo = 0;
  game.rewardedLevel = game.player.level;
  game.comboTimer = 0;
  game.bossActive = false;
  game.intermission = 0;
  beginWave(1);
}

function beginWave(waveNumber) {
  if (game.runType === "world") { beginWorldWave(waveNumber); return; }
  if (game.runType === "training") { initializeTraining(); return; }
  if (game.runType === "trial") { initializeAwakeningTrial(); return; }
  if (game.runType === "dungeon") {
    if (!game.dungeon) initializeDungeon(game.dungeonSeed);
    return;
  }
  game.wave = waveNumber;
  game.objective = null;
  game.objectiveUsed = false;
  game.player.wardReady = true;
  const nextRealm = realmForWave(game.runType, waveNumber);
  if (nextRealm !== game.realmIndex) {
    if (waveNumber > 1) {
      recordRealmResult(game.profile, game.runType, game.realmIndex, game.score, waveNumber - 1);
      saveProfile(game.profile);
    }
    if (game.runType === "adventure" && game.realmIndex >= 0) {
      recordUnique(game.profile.realms, game.realmIndex);
      recordFeat(game.profile, "realm-walker");
      saveProfile(game.profile);
    }
    game.realmIndex = nextRealm;
    game.hazard = null;
    game.zones.length = 0;
    game.hazardTimer = 4;
  }
  if (game.runType !== "classic") {
    beginExpandedWave(waveNumber);
    return;
  }
  if (BOSS_WAVES.includes(waveNumber)) {
    game.bossActive = true;
    const index = BOSS_WAVES.indexOf(waveNumber);
    const boss = new Boss(GAME_WIDTH / 2, 90, index);
    if (game.challenge) {
      boss.maxHealth = Math.round(boss.maxHealth * 1.2);
      boss.health = boss.maxHealth;
      boss.damage = Math.round(boss.damage * 1.1);
      boss.score = Math.round(boss.score * 1.5);
    }
    game.enemies = [boss];
    game.bannerText = BOSS_FORMS[index].name;
    game.bannerTime = 2;
    return;
  }
  game.bossActive = false;
  game.enemies = spawnWave(waveNumber, canvas);
  if (game.challenge) {
    for (const enemy of game.enemies) {
      enemy.maxHealth = Math.round(enemy.maxHealth * 1.25);
      enemy.health = enemy.maxHealth;
      enemy.score = Math.round(enemy.score * 1.5);
    }
  }
  game.bannerText = `Wave ${waveNumber}`;
  game.bannerTime = 1.6;
}

function returnToTitle() {
  if (["training","trial","world"].includes(game.runType)) game.runType = "classic";
  game.worldRun = null;
  if(game.expedition){game.expedition=null;game.runType="classic";}
  game.trial = null;
  game.training = null;
  game.labConfig=null;
  game.tutorial=null;
  game.mode = "title";
  game.dungeon = null;
  game.realmIndex = -1;
  game.enemies = [];
  game.projectiles = [];
  game.zones = [];
  for (const particle of game.particles) releaseParticle(particle);
  game.particles = [];
  game.floaters = [];
  game.shards = [];
  game.hazard = null;
  game.bannerTime = 0;
  game.player = new Player(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  mouse.down = false;
  mouse.charging = false;
  mouse.attackBuffer = 0;
  clearMovementKeys();
  game.highScore = readHighScore(scoreKey());
}

function endRun(won) {
  finishReplayCapture(won);
  if (game.runType === "world") { finishWorldRun(won); return; }
  if (game.runType === "training") { returnToTitle(); return; }
  if (game.runType === "trial") { finishAwakeningTrial(won); return; }
  saveAwakeningMastery(game.mastery);
  if (game.runType === "dungeon" && won) saveDungeonCheckpoint(true);
  if (game.runType !== "dungeon") recordRealmResult(game.profile, game.runType, game.realmIndex, game.score, game.wave);
  persistHighScore();
  game.profile.runs++;
  if (won) {
    game.profile.victories++;
    if (game.runType === "adventure") {
      recordUnique(game.profile.realms, 4);
      recordFeat(game.profile, "throne-conqueror");
    }
    spawnParticles(game.particles, game.player.x, game.player.y, 60, game.player.swordColor);
  }
  if (game.profile.kills >= 100) recordFeat(game.profile, "centurion");
  saveProfile(game.profile);
  if (!won) endAwakening(game.player);
  game.mode = won ? "victory" : "gameover";
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  if(replayViewerMode&&!replayApplying)return;
  if(!event.repeat)captureReplayKey(key);
  if (event.repeat && key !== "arrowleft" && key !== "arrowright") return;

  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    event.preventDefault();
  }

  if (key === "o" && !event.repeat) {
    if (game.mode === "title" || game.mode === "paused") {
      game.previousMode = game.mode;
      game.mode = "settings";
      return;
    }
    if (game.mode === "settings") {
      game.mode = game.previousMode || "title";
      return;
    }
  }
  if (game.mode === "settings") {
    if (key === "escape") {
      game.mode = game.previousMode || "title";
      return;
    }
    if (key === "arrowleft" || key === "arrowright") {
      game.volume = Math.max(0, Math.min(1, settings.volume + (key === "arrowright" ? 0.1 : -0.1)));
      settings.volume = game.volume;
      saveSettings();
    }
    if (key === "[" || key === "]") {
      settings.ambience = Math.max(0, Math.min(1, Math.round((settings.ambience + (key === "]" ? 0.1 : -0.1)) * 10) / 10));
      saveSettings();
    }
    if (key === "j" && !event.repeat) {
      settings.musicMuted = !settings.musicMuted;
      if (settings.musicMuted) updateAmbience(false, game.realmIndex);
      saveSettings();
    }
    if (key === "k" && !event.repeat) {
      settings.effectsMuted = !settings.effectsMuted;
      if (settings.effectsMuted) stopSoundVoices();
      saveSettings();
    }
    if (key === "n" && !event.repeat) {
      settings.notifications = !settings.notifications;
      saveSettings();
    }
    if (key === "m" && !event.repeat) {
      settings.reducedMotion = !settings.reducedMotion;
      saveSettings();
    }
    if (key === "s" && !event.repeat) {
      settings.shake = !settings.shake;
      saveSettings();
    }
    return;
  }
  if (tutorialMenuKey(key)) { if(key==="f1"||key==="?")event.preventDefault(); return; }
  if (spiritProfileKey(key)) return;
  if (spiritEndgameKey(key)) return;
  if (spiritSaveKey(key)) return;
  if (spiritAtlasKey(key)) return;
  if (spiritMasteryKey(key)) return;
  if (spiritStoryKey(key)) return;
  if (warGearKey(key)) return;
  if (spiritMenuKey(key)) return;
  if (armoryMenuKey(key)) return;
  if (labMenuKey(key)) return;
  if (buildMenuKey(key)) return;
  if (challengeMenuKey(key) || journalMenuKey(key)) return;
  if (raidMenuKey(key)) return;
  if (expeditionMenuKey(key)) return;
  if (replayMenuKey(key)) return;
  if (worldLoadoutKey(key)) return;
  if (worldMenuKey(key)) return;
  if (trialMenuKey(key)) return;
  if (awakeningMenuKey(key)) return;
  if (serviceKey(key)) return;
  if (game.mode === "skills") {
    const id = game.skillSelection, branch = Math.floor(id / 10), row = id % 10;
    if (key === "arrowup") game.skillSelection = branch * 10 + (row + 9) % 10;
    if (key === "arrowdown") game.skillSelection = branch * 10 + (row + 1) % 10;
    if (key === "arrowleft") game.skillSelection = ((branch + 2) % 3) * 10 + row;
    if (key === "arrowright") game.skillSelection = ((branch + 1) % 3) * 10 + row;
    if (key === "enter") purchaseDungeonSkill(game.dungeon, game.player, id);
    if (key === "y" || key === "escape") game.mode = game.skillReturn;
    return;
  }
  if (game.dungeon && ["playing", "paused"].includes(game.mode) && key === "y") {
    game.skillReturn = game.mode; game.skillSelection = 0;
    mouse.down = false; mouse.charging = false; mouse.attackBuffer = 0;
    clearMovementKeys(); game.mode = "skills";
    return;
  }
  if (forgeMenuKey(key)) return;
  if (game.mode === "inventory") {
    if (key === "c" && openDungeonForge()) return;
    if (key === "s") sortDungeonInventory();
    if (key === "f") {game.inventoryFilter=((game.inventoryFilter||0)+1)%3;game.inventoryIndex=0;}
    if (key === "arrowup") changeInventorySelection(-1);
    if (key === "arrowdown") changeInventorySelection(1);
    if (key === "enter") activateInventorySelection();
    if (key === "u") activateInventorySelection(true);
    if (key === "i" || key === "escape") game.mode = game.inventoryReturn;
    return;
  }
  if (game.dungeon && ["playing", "paused"].includes(game.mode) && key === "i") {
    game.inventoryReturn = game.mode;
    game.inventoryIndex = 0;
    game.inventoryFilter = 0;
    mouse.down = false; mouse.charging = false; mouse.attackBuffer = 0;
    clearMovementKeys();
    game.mode = "inventory";
    return;
  }

  if (game.mode === "upgrade" && ["1", "2", "3"].includes(key)) {
    const choice = game.choices[Number(key) - 1];
    const applied=applyUpgrade(game.player, choice);
    if (applied) game.buildHistory.push(choice.label);
    if(applied&&game.tutorial?.step===4)advanceTutorial();
    game.mode = "playing";
    if (game.dungeon) saveDungeonCheckpoint();
    return;
  }

  if (game.mode === "title" && key === "5" && game.hasDungeonSave) {
    restoreDungeonCheckpoint();
    return;
  }
  if (game.mode === "title" && key === "h") {
    game.recordMode = 0; game.recordRealm = 0; game.mode = "records";
    return;
  }
  if (game.mode === "records") {
    if (key === "arrowleft") game.recordMode = (game.recordMode + 2) % 3;
    if (key === "arrowright") game.recordMode = (game.recordMode + 1) % 3;
    if (key === "arrowup") game.recordRealm = (game.recordRealm + REALMS.length - 1) % REALMS.length;
    if (key === "arrowdown") game.recordRealm = (game.recordRealm + 1) % REALMS.length;
    if (key === "escape" || key === "h") game.mode = "title";
    return;
  }
  if (game.mode === "title" && key === "v") {
    game.cosmeticSelection = game.profile.cosmetic;
    game.trailSelection = game.profile.trail;
    game.cosmeticCategory = 0;
    game.mode = "cosmetics";
    return;
  }
  if (game.mode === "cosmetics") {
    if (key === "arrowup" || key === "arrowdown") game.cosmeticCategory = 1 - game.cosmeticCategory;
    if (key === "arrowleft" || key === "arrowright") {
      const step = key === "arrowright" ? 1 : -1;
      if (game.cosmeticCategory === 0) game.cosmeticSelection = (game.cosmeticSelection + step + COSMETICS.length) % COSMETICS.length;
      else game.trailSelection = (game.trailSelection + step + TRAIL_STYLES.length) % TRAIL_STYLES.length;
    } else if (key === "enter") {
      const equipped = game.cosmeticCategory === 0 ? selectCosmetic(game.profile, game.cosmeticSelection) :
        selectTrail(game.profile, game.trailSelection);
      if (equipped) game.mode = "title";
    } else if (key === "escape" || key === "v") game.mode = "title";
    return;
  }
  if (game.mode === "title" && ["1", "2", "3", "4"].includes(key)) {
    game.runType = ["classic", "adventure", "endless", "dungeon"][Number(key) - 1];
    game.highScore = readHighScore(scoreKey());
    return;
  }

  if (game.mode === "title" && key === "c") {
    game.challenge = !game.challenge;
    game.highScore = readHighScore(scoreKey());
    return;
  }

  if (game.mode === "title" && (key === "enter" || key === " ")) {
    resetRun();
    return;
  }

  if (["gameover", "victory"].includes(game.mode) && key === "u" && !event.repeat) {
    game.showSummary = !game.showSummary;
    return;
  }

  if (["paused", "gameover", "victory"].includes(game.mode) && key === "t") {
    if (game.mode === "paused") endRun(false);
    returnToTitle();
    return;
  }

  if ((game.mode === "gameover" || game.mode === "victory") && key === "r") {
    resetRun();
    return;
  }

  if (game.mode === "playing" && (key === "p" || key === "escape")) {
    mouse.down = false;
    mouse.charging = false;
    mouse.attackBuffer = 0;
    clearMovementKeys();
    game.mode = "paused";
    return;
  }

  if (game.mode === "paused" && (key === "p" || key === "escape")) {
    game.mode = "playing";
    return;
  }

  if (game.mode !== "playing") {
    return;
  }

  keys[key] = true;
  if(key==="n"&&!event.repeat&&cycleWarOrder(game.worldRun?.battlefield)){
    game.bannerText="Squad order · "+WAR_ORDERS[game.worldRun.battlefield.order];game.bannerTime=1;
  }
  if(key==="y"&&!event.repeat&&game.worldRun?.kind==="war"&&cycleWarCommand(game.worldRun.companion)){
    game.bannerText="Companion · "+WAR_COMMANDS[game.worldRun.companion.command];game.bannerTime=1;
  }
  if (key === "f" && !event.repeat) {
    if (game.worldRun?.kind==="war") interactSpiritBeacon();
    else if (game.worldRun) interactWorldSeal();
    else if (game.dungeon) interactDungeon();
    else startOptionalHunt();
  }

  if (key === "b" && game.player.level >= 3) {
    const elements = [null, "ember", "frost", "storm"];
    game.player.element = elements[(elements.indexOf(game.player.element) + 1) % elements.length];
    game.player.applyBladeStats();
  }

  if (key === "h" && game.runType === "training" && !event.repeat) resetTraining();
  if (key === "shift" && !event.repeat) airStepAttack(game.player, mouse.x, mouse.y);
  if (key === "g" && !event.repeat) { startGuard(game.player); }
  if (key === " " ) {
    if (!dash(game.player, keys, controller.move) && game.player.dashCooldown < 0.12) {
      game.player.dashBuffer = 0.12;
    } else if (game.player.dashTimer > 0) {
      spawnParticles(game.particles, game.player.x, game.player.y, 10, "#67e8f9");
      playDashSound();
    }
  }

  if (key === "r" && !event.repeat) {
    if (activeAwakening(game.player) ? activateAwakening(game.player, true) :
        castUltimate(game.player, game.enemies, worldState())) playTransformSound();
  }

  if (key === "q") {
    if (castEnergyBlast(game.player, mouse.x, mouse.y, game.projectiles)) {
      spawnParticles(game.particles, game.player.x, game.player.y, 8, "#22d3ee");
      playBlastSound();
    }
  }

  if (key === "e") {
    if (activeAwakening(game.player) ? activateAwakening(game.player) : transformWeapon(game.player)) {
      spawnParticles(game.particles, game.player.x, game.player.y, 22, game.player.swordColor);
      const label = activeAwakening(game.player);
      spawnDamageNumber(game.floaters, game.player.x, game.player.y - 26,
        label ? (game.player.awakening.form ? label.awaken : "Sealed") : game.player.bladeStage, "#c4b5fd");
      startScreenShake(5, 0.16);
      playTransformSound();
    }
  }
}
window.addEventListener("keydown", function (event) {
  if(event.target?.closest?.("[data-replay-controls]"))return;
  if (event.target?.closest?.("[data-menu-controls]")) {
    const warShortcut=(game.mode==="title"&&event.key===";")||game.mode.startsWith("spirit-")&&
      (event.key.startsWith("Arrow")||(event.key.length===1&&event.key!==" "&&!event.ctrlKey&&!event.metaKey&&!event.altKey));
    if (event.key === "Escape" || warShortcut) {
      event.preventDefault();
      handleKeyDown(event);
      syncMenuControls();
    }
    return;
  }
  inputMethod = "keyboard";
  handleKeyDown(event);
});

window.addEventListener("keyup", function (event) {
  keys[event.key.toLowerCase()] = false;
});

function clearMovementKeys() {
  for (const key in keys) keys[key] = false;
}

function suspendInput() {
  mouse.down = false;
  mouse.charging = false;
  mouse.attackBuffer = 0;
  if (controller.index !== null) controller.awaitingRelease = true;
  clearController();
  clearMovementKeys();
  if (game.mode === "playing") game.mode = "paused";
}
window.addEventListener("blur", suspendInput);
document.addEventListener?.("visibilitychange", function () {
  if (document.hidden) suspendInput();
});


function updateMousePosition(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  // Canvas borders are outside the logical drawing area.
  const borderX=canvas.clientLeft||0,borderY=canvas.clientTop||0;
  const width=rect.width-2*borderX,height=rect.height-2*borderY;
  if(width<=0||height<=0)return;
  mouse.screenX = Math.max(0, Math.min(GAME_WIDTH, (event.clientX - rect.left-borderX) * GAME_WIDTH / width));
  mouse.screenY = Math.max(0, Math.min(GAME_HEIGHT, (event.clientY - rect.top-borderY) * GAME_HEIGHT / height));
  const point = dungeonScreenToWorld(mouse.screenX, mouse.screenY);
  mouse.x = point.x; mouse.y = point.y;
}

canvas.addEventListener("mousemove", function (event) {
  inputMethod = "pointer";
  updateMousePosition(event);
});

canvas.addEventListener("mousedown", function (event) {
  inputMethod = "pointer";
  if (event.button === 2 && game.mode === "playing") {
    updateMousePosition(event);
    mouse.charging = true;
    game.player.chargeTime = 0;
    return;
  }
  if (event.button !== 0) return;
  updateMousePosition(event);
  if (worldMapClick(mouse.x, mouse.y)) return;
  if (game.mode === "title" || game.mode === "gameover" || game.mode === "victory") {
    mouse.down = false;
    resetRun();
    return;
  }

  if (game.mode === "playing") {
    mouse.down = true;
    mouse.attackBuffer = 0.14;
  }
});

function releaseChargedStrike() {
  captureReplayRelease();
  if (mouse.charging) {
    mouse.charging = false;
    const player = game.player;
    const threshold = Math.max(0.35, 0.7 * Math.pow(0.85, player.upgrades.quickcharge || 0));
    if (game.mode === "playing" && player.chargeTime >= threshold) {
      if (swordAttack(player, mouse.x, mouse.y, true)) playSwingSound(game.player.attackChain);
    }
    player.chargeTime = 0;
  }
}
window.addEventListener("mouseup", function (event) {
  if (event.button === 2) releaseChargedStrike();
  if (event.button === 0) {
    mouse.down = false;
  }
});

canvas.addEventListener("contextmenu", function (event) {
  event.preventDefault();
});

let arenaLayer = null;
let dungeonLayer = null, dungeonLayerRoom = null, dungeonLayerLocked = null;
function drawArena() {
  if (game.worldRun) { drawWorldArena(ctx, game.worldRun.region); return; }
  if (game.dungeon) {
    const room = currentDungeonRoom();
    if (!dungeonLayer || dungeonLayerRoom !== room || dungeonLayerLocked !== room.locked) {
      dungeonLayer = document.createElement("canvas");
      dungeonLayer.width = 960; dungeonLayer.height = 540;
      paintDungeonRoom(dungeonLayer.getContext("2d"), room);
      dungeonLayerRoom = room; dungeonLayerLocked = room.locked;
    }
    ctx.drawImage(dungeonLayer, 0, 0);
    return;
  }
  if (game.realmIndex >= 0) {
    drawRealmArena();
    return;
  }
  if (!arenaLayer) {
    arenaLayer = document.createElement("canvas");
    arenaLayer.width = GAME_WIDTH;
    arenaLayer.height = GAME_HEIGHT;
    paintArena(arenaLayer.getContext("2d"));
  }
  ctx.drawImage(arenaLayer, 0, 0);
}

let realmLayer = null;
let cachedRealmIndex = -1;
function drawRealmArena() {
  if (!realmLayer || cachedRealmIndex !== game.realmIndex) {
    realmLayer = document.createElement("canvas");
    realmLayer.width = GAME_WIDTH;
    realmLayer.height = GAME_HEIGHT;
    paintRealm(realmLayer.getContext("2d"), canvas, REALMS[game.realmIndex]);
    cachedRealmIndex = game.realmIndex;
  }
  ctx.drawImage(realmLayer, 0, 0);
}

function paintArena(ctx) {
  const gradient = ctx.createRadialGradient(
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2,
    40,
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2,
    520
  );
  gradient.addColorStop(0, "#171326");
  gradient.addColorStop(1, "#0c0a14");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.strokeStyle = "rgba(88, 70, 140, 0.18)";
  ctx.lineWidth = 1;
  for (let x = 0; x < GAME_WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y < GAME_HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
  }

  // Fixed runes give the arena depth without changing collision geometry.
  ctx.strokeStyle = "rgba(125, 100, 190, 0.16)";
  for (let x = 60; x < GAME_WIDTH; x += 120) {
    for (let y = 60; y < GAME_HEIGHT; y += 120) {
      ctx.beginPath();
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x + 5, y);
      ctx.lineTo(x, y + 7);
      ctx.lineTo(x - 5, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  ctx.strokeStyle = "rgba(167, 139, 250, 0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, GAME_WIDTH - 16, GAME_HEIGHT - 16);
}

function updatePlaying(deltaSeconds) {
  const world = worldState();
  tickAwakeningMastery(deltaSeconds);
  game.visualTime = ((game.visualTime || 0) + deltaSeconds) % 1000;
  game.masteryNoticeTime = Math.max(0, game.masteryNoticeTime - deltaSeconds);
  updateAwakeningBursts(game.player, deltaSeconds, world);
  if (game.dungeon?.transition > 0) {
    game.dungeon.transition = Math.max(0, game.dungeon.transition - deltaSeconds);
    return;
  }
  const previousX = game.player.x, previousY = game.player.y;
  game.player.update(keys, mouse, canvas, deltaSeconds, controller.move);
  if (game.dungeon) {
    updateDungeonMovement(previousX, previousY);
    updateDungeonCamera(deltaSeconds);
    if (inputMethod === "pointer" && mouse.screenX !== null) {
      const point = dungeonScreenToWorld(mouse.screenX, mouse.screenY);
      mouse.x = point.x; mouse.y = point.y;
    }
    updateDungeonFeatures(deltaSeconds);
    collectDungeonLoot();
  }
  updateAchievementQueue(deltaSeconds);
  updateRealmHazard(deltaSeconds, game, game.player, world);
  updateWorldHazard(deltaSeconds);
  if(game.worldRun?.kind==="war"){game.worldRun.metrics.seconds+=deltaSeconds;game.worldRun.techCooldown=Math.max(0,(game.worldRun.techCooldown||0)-deltaSeconds);tickSpiritBeacon(deltaSeconds);updateWarCompanion(deltaSeconds,world);updateWarBattlefield(deltaSeconds,world);updateWarCommander(deltaSeconds);tickWarEndgame(deltaSeconds);}
  updateZones(game.zones, deltaSeconds, game.player);
  if (game.player.dashBuffer > 0 && game.player.dashCooldown <= 0 && dash(game.player, keys, controller.move)) {
    game.player.dashBuffer = 0;
    spawnParticles(game.particles, game.player.x, game.player.y, 10, "#67e8f9");
    playDashSound();
  }
  if (game.player.level > game.rewardedLevel) {
    game.rewardedLevel += 1;
    game.choices = chooseUpgrades();
    game.mode = "upgrade";
    return;
  }
  game.bannerTime = Math.max(0, game.bannerTime - deltaSeconds);
  game.comboTimer = Math.max(0, game.comboTimer - deltaSeconds);
  if (game.comboTimer <= 0) {
    game.combo = 0;
  }

  for (const shard of game.shards) {
    const dx = game.player.x - shard.x;
    const dy = game.player.y - shard.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 160) {
      shard.x += (dx / dist) * 220 * deltaSeconds;
      shard.y += (dy / dist) * 220 * deltaSeconds;
    }
    shard.life -= deltaSeconds;
    if (dist < game.player.radius + 10) {
      game.player.gainEnergy(shard.energy);
      spawnParticles(game.particles, shard.x, shard.y, 6, "#22d3ee");
      shard.life = 0;
    }
  }
  removeExpired(game.shards, "life");

  if (game.player.dashTimer > 0) {
    spawnParticles(game.particles, game.player.x, game.player.y, 2, "#67e8f9");
  }

  if (mouse.charging) game.player.chargeTime = Math.min(1.5, game.player.chargeTime + deltaSeconds);

  if ((mouse.down || mouse.attackBuffer > 0 || controller.attack) && !mouse.charging && swordAttack(game.player, mouse.x, mouse.y)) {
    mouse.attackBuffer = 0;
    spawnParticles(game.particles, game.player.x, game.player.y, 4, game.player.swordColor);
    playSwingSound(game.player.attackChain);
  }
  mouse.attackBuffer = Math.max(0, mouse.attackBuffer - deltaSeconds);

  if (game.intermission > 0) {
    game.intermission -= deltaSeconds;
    if (game.intermission <= 0) {
      beginWave(game.wave + 1);
    }
  }

  world.neighborIndex=game.enemies.length>=32?enemyNeighborIndex.build(game.enemies):null;
  for (const enemy of game.enemies) {
    if (enemy.alive) {
      tickCombatPoise(enemy, deltaSeconds);
      tickBossCombat(enemy, deltaSeconds);
      enemy.guardBrokenTimer = Math.max(0, (enemy.guardBrokenTimer || 0) - deltaSeconds);
      enemy.guardBreakImmunity = Math.max(0, (enemy.guardBreakImmunity || 0) - deltaSeconds);
      enemy.stunImmunity = Math.max(0, (enemy.stunImmunity || 0) - deltaSeconds);
      if (enemy.stunTimer > 0) { enemy.stunTimer = Math.max(0, enemy.stunTimer - deltaSeconds); continue; }
      if(enemy.steamCooldown>0)enemy.steamCooldown=Math.max(0,enemy.steamCooldown-deltaSeconds);
      if (enemy.burnTimer > 0) {
        enemy.burnTimer -= deltaSeconds;
        enemy.burnTick -= deltaSeconds;
        if (enemy.burnTick <= 0 && enemy.alive) {
          enemy.burnTick += 0.5;
          resolveHit({ damage: enemy.burnDamage, hitIds: new Set() }, enemy, game.player, world);
        }
      }
      enemy.slowTimer = Math.max(0, (enemy.slowTimer || 0) - deltaSeconds);
      if (enemy.alive) {
        const x = enemy.x, y = enemy.y;
        enemy.update(deltaSeconds * (enemy.slowTimer > 0 ? 1 - enemy.slowFactor : 1), game.player, world);
        if (game.dungeon) {
          const nx = enemy.x, ny = enemy.y;
          enemy.x = x; enemy.y = y;
          moveDungeonActor(currentDungeonRoom(), enemy, nx, ny);
          enemy.safeX = enemy.x; enemy.safeY = enemy.y;
        }
      }
    }
  }
  separateEnemies(game.enemies,world.neighborIndex);
  if (game.dungeon) {
    const room = currentDungeonRoom();
    for (const enemy of game.enemies) {
      if (dungeonCircleBlocked(room, enemy.x, enemy.y, enemy.radius)) {
        enemy.x = enemy.safeX ?? enemy.x; enemy.y = enemy.safeY ?? enemy.y;
      }
    }
  }

  const activeSwing = game.player.lastSwing || game.player.swing;
  if (activeSwing) {
    hitRaidPillars(activeSwing,game.player);
    hitBossResonance(activeSwing,game.player);
    hitWorldConduits(activeSwing,game.player,world);
    if(game.worldRun?.kind==="war")hitSpiritStructures(activeSwing,game.player);
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      if (checkSwordHit(activeSwing, enemy, game.player) &&
          (!game.dungeon || dungeonLineClear(currentDungeonRoom(), game.player.x, game.player.y, enemy.x, enemy.y))) {
        resolveHit(activeSwing, enemy, game.player, world);
      }
    }
  }

  updateProjectiles(game.projectiles, canvas, deltaSeconds);
  blockAwakeningProjectiles(game.player, game.projectiles);
  if (game.dungeon) {
    const room = currentDungeonRoom();
    for (const shot of game.projectiles) if (dungeonCircleBlocked(room, shot.x, shot.y, shot.radius)) shot.life = 0;
  }
  resolveProjectileHits(game.projectiles, game.enemies, game.player, world);

  updateOptionalHunt(deltaSeconds);
  removeExpired(game.projectiles, "life");
  removeExpired(game.enemies, "alive");

  for (const particle of game.particles) {
    particle.update(deltaSeconds);
  }
  removeExpired(game.particles, "lifetime");
  updateFloaters(game.floaters, deltaSeconds);
  removeExpired(game.floaters, "life");

  if (game.combo >= 6) unlockAchievement("chain");

  if (game.runType === "training") { updateTraining(deltaSeconds); return; }
  if (game.runType === "trial") { updateAwakeningTrial(deltaSeconds); return; }
  if (game.runType === "world") { updateWorldEncounter(); return; }
  if (game.player.health <= 0) {
    endRun(false);
    return;
  }

  if (game.dungeon) {
    finishDungeonEncounter();
    return;
  }
  const living = game.enemies.length;
  if (living === 0 && game.intermission <= 0 && game.bannerTime <= 0.2) {
    if (game.bossActive && isFinalEncounter()) {
      game.score += 1500;
      persistHighScore();
      if (game.runType === "classic") unlockAchievement("warden");
      endRun(true);
      return;
    }
    game.score += 150 * game.wave;
    persistHighScore();
    game.player.health = Math.min(game.player.maxHealth, game.player.health + 12);
    game.player.gainEnergy(10);
    game.player.health = Math.min(game.player.maxHealth, game.player.health + (game.player.upgrades.rest || 0) * 5);
    game.bannerText = game.wave >= FINAL_WAVE ? "The seal weakens" : "Wave cleared";
    game.bannerTime = 1.3;
    game.intermission = 1.5;
  }
}

function drawScene() {
  ctx.save();
  if (settings.shake && !settings.reducedMotion) ctx.translate(screenShake.x, screenShake.y);
  if (game.dungeon) {
    const camera = game.dungeon.camera;
    ctx.scale(camera.zoom, camera.zoom); ctx.translate(-camera.x, -camera.y);
  }
  drawArena();
  drawWorldDecor(ctx);
  drawSpiritBeacon(ctx);drawWarCompanion(ctx);drawSpiritBattlefield(ctx);drawWarCommanderSignal(ctx);drawWarEndgameHazard(ctx);
  if(game.mode==="playing")drawBossResonance(ctx);
  drawAwakeningTelegraphs(ctx, game.player);
  if (game.dungeon) {
    drawDungeonLighting(ctx, currentDungeonRoom());
    drawSanctuaryNpcs(ctx, currentDungeonRoom());
    drawDungeonFeatures(ctx, currentDungeonRoom());
    drawDungeonLoot(ctx, currentDungeonRoom());
    drawBossSeals(ctx);
  }

  if (!settings.reducedMotion) {
    for (const particle of game.particles) particle.draw(ctx);
  }

  for (const enemy of game.enemies) {
    if (game.dungeon) drawDungeonShadow(ctx, enemy);
    enemy.draw(ctx, !!game.dungeon && game.enemies.length > 24);
  }

  drawRealmHazard(ctx, game);
  drawZones(ctx, game.zones);
  drawProjectiles(ctx, game.projectiles);
  for (const shard of game.shards) {
    ctx.save();
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath();
    ctx.arc(shard.x, shard.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (game.dungeon) drawDungeonShadow(ctx, game.player);
  drawAwakeningAura(ctx, game.player);
  game.player.draw(ctx);
  drawFloaters(ctx, game.floaters);

  ctx.restore();

  if (game.mode === "playing") {
    const boss = game.enemies.find((enemy) => enemy.type === "boss" && enemy.alive);
    drawHud(ctx, game.player, game.wave, game.score, game.highScore, {
      combo: game.combo,
      bossHealth: boss
        ? { current: boss.health, max: boss.maxHealth, phase: boss.phase, name: boss.name }
        : null,
    });
  }

  if (game.mode === "playing") {
    drawTraining(ctx);
    drawTrialHud(ctx);
    drawWorldHud(ctx);
    if (game.dungeon) {
      drawDungeonMap(ctx, game.dungeon);
      drawDungeonPrompt(ctx, currentDungeonRoom());
    }
    drawThreatIndicators(ctx, game.projectiles);
    if(!["training","trial","world"].includes(game.runType))drawOptionalHunt(ctx, game);
    drawAchievementToast(ctx);
    drawMasteryNotice(ctx);
  }
  const dungeonIntro = game.dungeon && game.mode === "playing" && game.enemies[0] instanceof DungeonBoss &&
    game.bannerText === game.enemies[0].name && game.bannerTime > 0;
  if (dungeonIntro) drawDungeonBossIntro(ctx, game.enemies[0], game.bannerTime);
  else drawWaveBanner(ctx, game.bannerText, game.bannerTime);
  if (game.mode === "playing" && game.bossActive && game.bannerTime > 0 && !dungeonIntro) {
    if(game.enemies[0] instanceof RaidBoss)drawRaidIntro(ctx,game.enemies[0]);
    else drawBossPreview(ctx, game.enemies[0]);
  }

  if (game.player.hurtFlash > 0 && game.mode === "playing") {
    ctx.save();
    ctx.strokeStyle = `rgba(251, 113, 133, ${game.player.hurtFlash * 2})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, GAME_WIDTH - 8, GAME_HEIGHT - 8);
    ctx.restore();
  }

  if (game.mode === "settings") {
    drawOverlay(ctx, "Settings", [
      `${controller.index !== null && controller.selection === 0 ? "▸ " : ""}Volume  ${Math.round(settings.volume * 100)}%  ·  Left / Right`,
      `${controller.index !== null && controller.selection === 1 ? "▸ " : ""}Ambience  ${Math.round(settings.ambience * 100)}%  ·  [ / ]`,
      `${controller.index !== null && controller.selection === 2 ? "▸ " : ""}Screen shake  ${settings.shake ? "On" : "Off"}  ·  S to toggle`,
      `${controller.index !== null && controller.selection === 3 ? "▸ " : ""}Reduced motion  ${settings.reducedMotion ? "On" : "Off"}  ·  M to toggle`,
      `${controller.index !== null && controller.selection === 4 ? "▸ " : ""}Notifications ${settings.notifications ? "On" : "Off"}  ·  N to toggle`,
      `${controller.index !== null && controller.selection === 5 ? "▸ " : ""}Music ${settings.musicMuted ? "Muted" : "On"}  ·  J to toggle`,
      `${controller.index !== null && controller.selection === 6 ? "▸ " : ""}Effects ${settings.effectsMuted ? "Muted" : "On"}  ·  K to toggle`,
      "O to return",
    ], "#67e8f9");
  } else if (["dialogue", "quests", "shop", "map"].includes(game.mode)) {
    drawDungeonService(ctx);
  } else if (game.mode === "controls") {
    drawControlsReference(ctx);
  } else if (game.mode === "tutorial-complete") {
    drawOverlay(ctx,"Training complete",["Enter · Start Adventure","Esc · Return to title"],"#67e8f9");
  } else if (game.mode === "lab-setup") {
    drawLabSetup(ctx);
  } else if (game.mode === "build-summary") {
    drawBuildSummary(ctx);
  } else if (game.mode === "challenge-setup") {
    drawChallengeSetup(ctx);
  } else if (game.mode === "raid-setup") {
    drawRaidSetup(ctx);
  } else if (game.mode === "expedition-setup") {
    drawExpeditionSetup(ctx);
  } else if (game.mode === "replay-menu") {
    drawReplayMenu(ctx);
  } else if (game.mode === "spirit-operations") {
    drawSpiritOperations(ctx);
  } else if (game.mode === "spirit-profile") {
    drawSpiritProfile(ctx);
  } else if (game.mode === "spirit-endgame") {
    drawSpiritEndgame(ctx);
  } else if (["spirit-save","spirit-import"].includes(game.mode)) {
    drawSpiritSave(ctx);
  } else if (game.mode === "spirit-atlas") {
    drawSpiritAtlas(ctx);
  } else if (game.mode === "spirit-diplomacy") {
    drawSpiritDiplomacy(ctx);
  } else if (game.mode === "spirit-mastery") {
    drawSpiritMastery(ctx);
  } else if (game.mode === "spirit-story") {
    drawSpiritStory(ctx);
  } else if (game.mode === "spirit-gear") {
    drawSpiritGear(ctx);
  } else if (game.mode === "spirit-war") {
    drawSpiritMenu(ctx);
  } else if (game.mode === "world-loadout") {
    drawWorldLoadout(ctx);
  } else if (["world-map","world-story","world-journal","world-tournament","world-practice","world-arrival"].includes(game.mode)) {
    drawWorldMenu(ctx);
  } else if (game.mode === "trials") {
    drawTrialMenu(ctx);
  } else if (game.mode === "art-preview") {
    drawWeaponPreview(ctx);
  } else if (["weapons","mastery"].includes(game.mode)) {
    drawAwakeningMenu(ctx);
  } else if (game.mode === "skills") {
    drawDungeonSkills(ctx);
  } else if (game.mode === "forge") {
    drawForge(ctx);
  } else if (game.mode === "inventory") {
    drawDungeonInventory(ctx);
  } else if (game.mode === "records") {
    drawRealmRecords(ctx, game);
  } else if (game.mode === "cosmetics") {
    drawCosmeticScreen(ctx, game);
  } else if (game.mode === "upgrade") {
    drawUpgradeChoices(ctx,game.player,game.choices);
  } else if (game.mode === "title") {
    drawTitleScreen(ctx, game.highScore, game.challenge, game.achievements, game.runType, game.profile, game.hasDungeonSave);
  } else if (game.mode === "paused") {
    drawPauseScreen(ctx);
  } else if (["gameover","victory"].includes(game.mode) && game.runType === "world") {
    drawWorldResult(ctx);
  } else if (["gameover","victory"].includes(game.mode) && game.runType === "trial") {
    drawTrialResult(ctx);
  } else if (game.mode === "gameover") {
    drawEndScreen(ctx, game.score, game.highScore, false, game.runType);
  } else if (game.mode === "victory") {
    drawEndScreen(ctx, game.score, game.highScore, true, game.runType);
  }
  if (["gameover", "victory"].includes(game.mode)) drawRunSummary(ctx, game);
}

let inputMethod = "keyboard";
const controller = { move: null, attack: false, buttons: [], index: null, selection: 0, mode: null, awaitingRelease: false };

function clearController() {
  controller.move = null;
  controller.attack = false;
  controller.buttons = [];
  controller.index = null;
  controller.selection = 0;
  controller.mode = null;
}

function updateController(navigation) {
  if(armoryIsOpen()){clearController();controller.awaitingRelease=true;return;}
  const pad = readGamepad(navigation);
  if (!pad) {
    if (controller.index !== null) {
      controller.awaitingRelease = true;
      if (game.mode === "playing") {
        mouse.down = false;
        mouse.charging = false;
        clearMovementKeys();
        game.mode = "paused";
      }
    }
    clearController();
    return;
  }
  // A held button on reconnection must not trigger an action or resume a run.
  if (controller.awaitingRelease) {
    if (pad.buttons.some(Boolean)) return;
    controller.awaitingRelease = false;
  }
  if (controller.index !== pad.index) clearController();
  if (Math.hypot(pad.move.x, pad.move.y, pad.aim.x, pad.aim.y) > 0 || pad.buttons.some(Boolean)) {
    inputMethod = "controller";
  }
  const previous = controller.buttons;
  controller.index = pad.index;
  controller.move = pad.move;
  controller.attack = game.mode === "playing" && Boolean(pad.buttons[0]);
  if (controller.attack && !previous[0]) mouse.attackBuffer = 0.14;
  if (controller.mode !== game.mode) {
    controller.mode = game.mode;
    controller.selection = 0;
  }
  if (game.mode !== "playing") navigateControllerMenu(pad.buttons, previous);
  if (game.mode === "playing" && (game.dungeon||game.worldRun?.kind==="war") && pad.buttons[4] && !previous[4]) {
    handleKeyDown({key: "f", repeat: false, preventDefault() {}});
  }
  if (game.mode === "playing" && pad.buttons[9] && !previous[9]) {
    handleKeyDown({ key: "p", repeat: false, preventDefault() {} });
  }
  if (game.mode === "playing") {
    if (pad.buttons[7] && !previous[7] && !mouse.charging) {
      mouse.charging = true; game.player.chargeTime = 0;
    }
    if (!pad.buttons[7] && previous[7]) releaseChargedStrike();
    if (Math.hypot(pad.aim.x, pad.aim.y) > 0) {
      mouse.x = game.player.x + pad.aim.x * 150;
      mouse.y = game.player.y + pad.aim.y * 150;
    }
    if(game.worldRun?.kind==="war"){
      if(pad.buttons[12]&&!previous[12])handleKeyDown({key:"y",repeat:false,preventDefault(){}});
      if(pad.buttons[13]&&!previous[13])handleKeyDown({key:"n",repeat:false,preventDefault(){}});
    }
    for (const [button, key] of [[1, " "], [2, "q"], [3, "e"], [5, "r"], [6, "g"], [8, "shift"]]) {
      if (pad.buttons[button] && !previous[button]) {
        handleKeyDown({ key, repeat: false, preventDefault() {} });
        keys[key] = false;
      }
    }
  }
  controller.buttons = pad.buttons;
}

function navigateControllerMenu(buttons, previous) {
  const pressed = index => buttons[index] && !previous[index];
  const send = key => handleKeyDown({ key, repeat: false, preventDefault() {} });
  if (game.mode === "title") {
    if (pressed(14) || pressed(15)) {
      const modes = ["classic", "adventure", "endless", "dungeon"];
      const index = (modes.indexOf(game.runType) + (pressed(15) ? 1 : 3)) % 4;
      send(String(index + 1));
    }
    if ((pressed(6)&&buttons[7])||(pressed(7)&&buttons[6])) send(";");
    else if (pressed(0) || pressed(9)) send("Enter");
    else if ((pressed(4)&&buttons[5])||(pressed(5)&&buttons[4])) send("d");
    else if ((pressed(3)&&buttons[7])||(pressed(7)&&buttons[3])) send("9");
    else if (pressed(3)) send("o");
    else if (pressed(2)) send("6");
    else if (pressed(5)) send("8");
    else if (pressed(4)) send("h");
    else if (pressed(6)) send("w");
    else if (pressed(10)) send("j");
    else if (pressed(11)) send("u");
    else if (pressed(8)) send("l");
    else if (pressed(7)) send("x");
  } else if (game.mode.startsWith("spirit-")) {
    const actions=menuActions(game);
    if(!actions.length)return;
    if(pressed(12)||pressed(14))controller.selection=(controller.selection+actions.length-1)%actions.length;
    if(pressed(13)||pressed(15))controller.selection=(controller.selection+1)%actions.length;
    if(pressed(0))send(actions[controller.selection%actions.length][1]);
    else if(pressed(1))send("Escape");
    const buttonsInMenu=document.querySelectorAll?.("#menu-controls button")||[];
    if((pressed(12)||pressed(13)||pressed(14)||pressed(15))&&buttonsInMenu[controller.selection])buttonsInMenu[controller.selection].focus();
  } else if (game.mode==="controls"||game.mode==="tutorial-complete") {
    if(pressed(1))send("Escape");else if(pressed(0))send(game.mode==="controls"?"Escape":"Enter");
  } else if (["raid-setup","forge","expedition-setup","replay-menu","challenge-setup","build-summary","lab-setup"].includes(game.mode)) {
    const extra=game.mode==="raid-setup"?"m":game.mode==="forge"?"a":game.mode==="replay-menu"?"r":"n";
    for(const [button,key] of [[12,"ArrowUp"],[13,"ArrowDown"],[14,"ArrowLeft"],[15,"ArrowRight"],[0,"Enter"],[1,"Escape"],[2,extra]])
      if(pressed(button))send(key);
    if(game.mode==="raid-setup"&&pressed(3))send("p");
  } else if (["weapons","mastery","trials","art-preview","world-loadout","world-map","world-story","world-journal","world-tournament","world-practice","world-arrival"].includes(game.mode)) {
    const extra=game.mode==="world-journal"?[[2,"f"],[3,"g"]]:
      game.mode==="world-map"?[[7,"v"],[3,"i"]]:[];
    for (const [button,key] of [[12,"ArrowUp"],[13,"ArrowDown"],[14,"ArrowLeft"],[15,"ArrowRight"],[0,"Enter"],[1,"Escape"],...(extra.length?extra:[[2,"c"],[3,"i"],[7,"n"]]),[4,"y"],[5,"t"],[6,"k"]])
      if (pressed(button)) send(key);
  } else if (["dialogue", "quests", "shop", "map"].includes(game.mode)) {
    for (const [button, key] of [[12, "ArrowUp"], [13, "ArrowDown"], [0, "Enter"], [1, "Escape"]]) {
      if (pressed(button)) send(key);
    }
  } else if (game.mode === "skills") {
    for (const [button, key] of [[12, "ArrowUp"], [13, "ArrowDown"], [14, "ArrowLeft"], [15, "ArrowRight"], [0, "Enter"], [1, "Escape"]]) {
      if (pressed(button)) send(key);
    }
  } else if (game.mode === "inventory") {
    for (const [button, key] of [[12, "ArrowUp"], [13, "ArrowDown"], [0, "Enter"], [2, "u"], [3, "c"], [4, "f"], [5, "s"], [1, "Escape"]]) {
      if (pressed(button)) send(key);
    }
  } else if (game.mode === "records") {
    for (const [button, key] of [[12, "ArrowUp"], [13, "ArrowDown"], [14, "ArrowLeft"], [15, "ArrowRight"], [1, "Escape"]]) {
      if (pressed(button)) send(key);
    }
  } else if (game.mode === "cosmetics") {
    if (pressed(12)) send("ArrowUp");
    if (pressed(13)) send("ArrowDown");
    if (pressed(14)) send("ArrowLeft");
    if (pressed(15)) send("ArrowRight");
    if (pressed(0)) send("Enter");
    else if (pressed(1)) send("Escape");
  } else if (game.mode === "upgrade") {
    if (pressed(12) || pressed(14)) controller.selection = (controller.selection + 2) % 3;
    if (pressed(13) || pressed(15)) controller.selection = (controller.selection + 1) % 3;
    if (pressed(0)) send(String(controller.selection + 1));
  } else if (game.mode === "settings") {
    if (pressed(12)) controller.selection = (controller.selection + 6) % 7;
    if (pressed(13)) controller.selection = (controller.selection + 1) % 7;
    if (pressed(14) || pressed(15)) {
      const keys = pressed(15) ? ["ArrowRight", "]", "s", "m", "n", "j", "k"] : ["ArrowLeft", "[", "s", "m", "n", "j", "k"];
      send(keys[controller.selection]);
    }
    if (pressed(1) || pressed(3) || pressed(9)) send("o");
  } else if (game.mode === "paused") {
    if (pressed(0) || pressed(1) || pressed(9)) send("p");
    else if (pressed(3)) send("o");
    else if (pressed(2)) send("t");
  } else if (game.mode === "gameover" || game.mode === "victory") {
    if (pressed(0)) send("r");
    else if (pressed(1)) send("t");
  }
}

let displayedMode = "title";
let transitionTime = 0;
const SIMULATION_STEP = 1 / 120;
let lastTimestamp = null;
let accumulatedTime = 0;

function gameLoop(timestamp) {
  if(replayViewerMode){
    updateReplayViewer(timestamp);drawScene();requestAnimationFrame(gameLoop);return;
  }
  performanceMonitor.update(timestamp);
  syncMenuControls();
  syncWarStatus();
  updateController(typeof navigator === "undefined" ? null : navigator);
  const elapsed = lastTimestamp === null ? 0 : Math.min(Math.max(0, (timestamp - lastTimestamp) / 1000), 0.1);
  lastTimestamp = timestamp;
  accumulatedTime += elapsed;

  while (accumulatedTime >= SIMULATION_STEP) {
    updateScreenShake(SIMULATION_STEP);
    if (game.mode === "playing") {
      captureReplayTick();
      updatePlaying(SIMULATION_STEP);
      if(["victory","gameover"].includes(game.mode))finishReplayCapture(game.mode==="victory");
    } else if (game.mode === "title") {
      game.player.aimAngle += SIMULATION_STEP * 0.6;
    } else if (game.mode === "victory" || game.mode === "gameover") {
      for (const particle of game.particles) particle.update(SIMULATION_STEP);
      removeExpired(game.particles, "lifetime");
    }
    accumulatedTime -= SIMULATION_STEP;
  }

  updateAmbience(game.mode === "playing", game.worldRun ? 10+game.worldRun.region : game.realmIndex);
  if (displayedMode !== game.mode) {
    displayedMode = game.mode;
    syncTouchControls();
    transitionTime = 0.18;
  }
  transitionTime = Math.max(0, transitionTime - elapsed);
  drawScene();
  if (game.dungeon?.transition > 0 && !settings.reducedMotion) {
    ctx.fillStyle = "rgba(10, 8, 20, " + Math.min(0.7, game.dungeon.transition * 2) + ")";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }
  if (transitionTime > 0 && !settings.reducedMotion) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 8, 20, " + (transitionTime * 0.7) + ")";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.restore();
  }
  requestAnimationFrame(gameLoop);
}

initializeReplayViewer();
requestAnimationFrame(gameLoop);


// Optional hunts add a marked elite to the current wave, once per wave.
function startOptionalHunt() {
  if (game.mode !== "playing" || game.bossActive || game.intermission > 0 || game.objectiveUsed) return false;
  const target = createRealmEnemy("elite", GAME_WIDTH - 40, GAME_HEIGHT / 2, game.wave);
  target.spawnDelay = 0.85;
  game.enemies.push(target);
  game.objective = { target, remaining: 12, status: "active" };
  game.objectiveUsed = true;
  return true;
}

function updateOptionalHunt(dt) {
  const hunt = game.objective;
  if (!hunt || hunt.status !== "active") return;
  hunt.remaining = Math.max(0, hunt.remaining - dt);
  if (!hunt.target.alive && hunt.remaining > 0) {
    hunt.status = "complete";
    game.score += 250;
    game.player.gainEnergy(25);
    spawnDamageNumber(game.floaters, game.player.x, game.player.y - 30, "HUNT +250", "#fde68a");
  } else if (hunt.remaining <= 0) {
    hunt.status = "failed";
  }
}

const achievementQueue = { pending: [], current: null, remaining: 0 };
function queueAchievement(id) {
  if (!settings.notifications || achievementQueue.current === id || achievementQueue.pending.includes(id)) return;
  achievementQueue.pending.push(id);
}
function updateAchievementQueue(dt) {
  if (!settings.notifications) {
    achievementQueue.pending.length = 0;
    achievementQueue.current = null;
    return;
  }
  achievementQueue.remaining -= dt;
  if (achievementQueue.remaining <= 0) {
    achievementQueue.current = achievementQueue.pending.shift() || null;
    achievementQueue.remaining = achievementQueue.current ? 3 : 0;
  }
}
function drawAchievementToast(context) {
  if (!settings.notifications || !achievementQueue.current) return;
  context.save();
  context.textAlign = "right";
  context.font = "14px Trebuchet MS, sans-serif";
  context.fillStyle = "rgba(10, 8, 20, 0.9)";
  context.fillRect(GAME_WIDTH - 240, 104, 230, 30);
  context.fillStyle = "#fde68a";
  context.fillText("Achievement  ·  " + achievementQueue.current, GAME_WIDTH - 18, 124, 216);
  context.restore();
}
