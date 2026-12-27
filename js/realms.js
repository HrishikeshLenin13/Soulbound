// A small deterministic generator for encounter and offer reproduction.
function createSeededRandom(seed) {
  let state = Number(seed) >>> 0;
  return function () {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
let encounterRandom = Math.random;
let offerRandom = Math.random;
let combatRandom = Math.random;

function resetRunRandom(seed = null) {
  encounterRandom = seed === null ? Math.random : createSeededRandom(seed);
  offerRandom = seed === null ? Math.random : createSeededRandom((Number(seed) ^ 0x9e3779b9) >>> 0);
  combatRandom = seed === null ? Math.random : createSeededRandom((Number(seed) ^ 0x85ebca6b) >>> 0);
}

// Three encounters per realm, with two bosses in the final realm.
const REALMS = [
  { name: "The Forgotten Forest", base: "#10271f", edge: "#08140f", ink: "#78bc88", motif: "leaf", hazard: "spores", enemies: ["thorn", "mender", "wisp"] },
  { name: "The Ashen Citadel", base: "#32201b", edge: "#180e0c", ink: "#e49b60", motif: "stone", hazard: "embers", enemies: ["bulwark", "cinder", "caller"] },
  { name: "The Frozen Abyss", base: "#132936", edge: "#08141f", ink: "#87d9ef", motif: "ice", hazard: "frost", enemies: ["frostguard", "iceeye", "wisp"] },
  { name: "The Crimson Rift", base: "#341322", edge: "#1b0913", ink: "#ef758d", motif: "rift", hazard: "rift", enemies: ["shadeblade", "riftcaller", "sniper"] },
  { name: "The Celestial Throne", base: "#241a39", edge: "#100b20", ink: "#c1a3ff", motif: "star", hazard: "stars", enemies: ["seraph", "oracle", "elite"] },
];

function realmForWave(runType, wave) {
  if (runType === "adventure") return Math.min(4, Math.floor((wave - 1) / 3));
  if (runType === "endless") return Math.floor((wave - 1) / 4) % REALMS.length;
  return -1;
}

function updateRealmHazard(deltaTime, state, player, world) {
  if (state.realmIndex < 0) return;
  state.hazardTimer -= deltaTime;
  if (state.hazardTimer <= 0 && !state.hazard) {
    state.hazard = {
      x: 70 + encounterRandom() * (GAME_WIDTH - 140),
      y: 80 + encounterRandom() * (GAME_HEIGHT - 150),
      radius: 42 + state.realmIndex * 4,
      timer: 1.15,
      active: false,
      hit: false,
    };
  }
  const hazard = state.hazard;
  if (!hazard) return;
  hazard.timer -= deltaTime;
  if (hazard.timer <= 0 && !hazard.active) {
    hazard.active = true;
    hazard.timer = 0.55;
  }
  if (hazard.active && !hazard.hit && Math.hypot(player.x - hazard.x, player.y - hazard.y) < hazard.radius + player.radius) {
    hazard.hit = true;
    const kind = REALMS[state.realmIndex].hazard;
    if (kind === "spores") {
      player.health = Math.min(player.maxHealth, player.health + 12);
    } else if (kind === "stars") {
      player.gainEnergy(15);
    } else if (player.takeDamage(kind === "embers" ? 16 : 12, kind)) {
      if (kind === "frost") player.slowTimer = 1;
      if (kind === "rift") {
        player.x = Math.max(player.radius, Math.min(GAME_WIDTH - player.radius, player.x + (player.x < hazard.x ? -35 : 35)));
      }
    }
  }
  if (hazard.active && hazard.timer <= 0) {
    state.hazard = null;
    state.hazardTimer = 4.5;
  }
}

function drawRealmHazard(context, state) {
  const hazard = state.hazard;
  if (!hazard) return;
  const color = REALMS[state.realmIndex].ink;
  context.save();
  context.fillStyle = color;
  context.strokeStyle = color;
  context.globalAlpha = hazard.active ? 0.35 : 0.13;
  context.beginPath();
  context.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.85;
  context.lineWidth = 2;
  strokeWarningPath(context, color);
  const labels = ["HEAL", "EMBER", "FROST", "RIFT", "SPIRIT"];
  context.globalAlpha = 1;
  context.fillStyle = "#f8fafc";
  context.font = "bold 11px sans-serif";
  context.textAlign = "center";
  context.fillText(labels[state.realmIndex], hazard.x, hazard.y + 4);
  context.restore();
}

function paintRealm(context, canvas, realm) {
  const gradient = context.createRadialGradient(480, 250, 30, 480, 250, 550);
  gradient.addColorStop(0, realm.base);
  gradient.addColorStop(1, realm.edge);
  context.fillStyle = gradient;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  context.strokeStyle = realm.ink;
  context.globalAlpha = 0.19;
  for (let x = 30; x < GAME_WIDTH; x += 80) {
    for (let y = 30; y < GAME_HEIGHT; y += 80) {
      context.beginPath();
      if (realm.motif === "leaf") {
        context.ellipse(x, y, 7, 15, 0.5, 0, Math.PI * 2);
      } else if (realm.motif === "stone") {
        context.rect(x - 14, y - 8, 28, 16);
      } else if (realm.motif === "ice") {
        context.moveTo(x, y - 15); context.lineTo(x + 9, y); context.lineTo(x, y + 15); context.lineTo(x - 9, y); context.closePath();
      } else if (realm.motif === "rift") {
        context.moveTo(x - 15, y + 8); context.lineTo(x, y - 8); context.lineTo(x + 5, y + 3); context.lineTo(x + 16, y - 12);
      } else {
        context.arc(x, y, 9, 0, Math.PI * 2);
        context.moveTo(x - 14, y); context.lineTo(x + 14, y);
        context.moveTo(x, y - 14); context.lineTo(x, y + 14);
      }
      context.stroke();
    }
  }
  context.globalAlpha = 1;
  context.strokeStyle = realm.ink;
  context.strokeRect(8, 8, GAME_WIDTH - 16, GAME_HEIGHT - 16);
}

const ADVENTURE_BOSSES = { 3: 0, 6: 1, 9: 2, 12: 3, 14: 4, 15: 5 };

function isFinalEncounter() {
  return game.runType === "classic" ? game.wave >= FINAL_WAVE :
    game.runType === "adventure" && game.wave >= 15;
}

const ENCOUNTER_COST = {
  thorn: 3, mender: 3, wisp: 1, bulwark: 3, cinder: 2, caller: 4,
  frostguard: 3, iceeye: 2, shadeblade: 2, riftcaller: 4, sniper: 2,
  seraph: 1, oracle: 2, elite: 4,
};

function composeEncounter(realm, wave, random = encounterRandom) {
  const budget = Math.min(55, 5 + Math.floor(wave * 2.1));
  let remaining = budget;
  const types = [];
  const counts = {};
  while (remaining > 0 && types.length < 24) {
    const available = realm.enemies.filter(type => ENCOUNTER_COST[type] <= remaining &&
      (counts[type] || 0) < Math.max(3, Math.ceil(budget / ENCOUNTER_COST[type] / 2)));
    if (!available.length) break;
    const type = available[Math.floor(random() * available.length)];
    types.push(type);
    counts[type] = (counts[type] || 0) + 1;
    remaining -= ENCOUNTER_COST[type];
  }
  return { types, budget, spent: budget - remaining };
}

// Each realm alternates between a paired front and a flanking formation.
function encounterPosition(realmIndex, wave, slot, canvas, player) {
  const formation = (realmIndex + wave) % 2;
  const edge = formation === 0 ? slot % 2 : (slot + Math.floor(slot / 3)) % 4;
  const fraction = ((Math.floor(slot / (formation === 0 ? 2 : 4)) % 7) + 1) / 8;
  const margin = 36;
  let x = edge === 0 ? margin : edge === 1 ? GAME_WIDTH - margin :
    margin + fraction * (GAME_WIDTH - margin * 2);
  let y = edge === 2 ? margin : edge === 3 ? GAME_HEIGHT - margin :
    margin + fraction * (GAME_HEIGHT - margin * 2);
  if (Math.hypot(x - player.x, y - player.y) < 120) {
    x = GAME_WIDTH - x;
    y = GAME_HEIGHT - y;
    if (Math.hypot(x - player.x, y - player.y) < 120) {
      x = player.x < GAME_WIDTH / 2 ? GAME_WIDTH - margin : margin;
    }
  }
  return { x, y };
}

function beginExpandedWave(wave) {
  const realm = REALMS[game.realmIndex];
  const bossIndex = game.runType === "adventure" ? ADVENTURE_BOSSES[wave] :
    wave % 5 === 0 ? (Math.floor(wave / 5) - 1) % 6 : undefined;
  game.bossActive = bossIndex !== undefined;
  if (game.bossActive) {
    game.enemies = [createRealmBoss(bossIndex, GAME_WIDTH / 2, 90, wave)];
    game.bannerText = game.enemies[0].name;
    game.bannerTime = 2;
    return;
  }
  game.enemies = [];
  const encounter = composeEncounter(realm, wave);
  for (let i = 0; i < encounter.types.length; i++) {
    const type = encounter.types[i];
    const { x, y } = encounterPosition(game.realmIndex, wave, i, canvas, game.player);
    const enemy = createRealmEnemy(type, x, y, wave);
    enemy.spawnDelay = 0.6 + i * 0.08;
    game.enemies.push(enemy);
  }
  game.bannerText = realm.name + " · " + wave;
  game.bannerTime = 1.6;
}

