// Weapon data controls form statistics. The original blade remains the default.
const AWAKENING_PATHS = [
  {id:"eclipse-fang", name:"Eclipse Fang", color:"#b99aff", passive:"critical", primary:"shadow",
    charge:"blink", signature:"dominion", awaken:"Shadowstep Assault", ultimate:"Eclipse Dominion",
    trade:"Fast critical strikes, shorter reach", stats:[.92, .88, 1.12], chargeCost:12},
  {id:"crimson-sovereign", name:"Crimson Sovereign", color:"#ff7185", passive:"counter",
    primary:"reversal", charge:"siphon", signature:"cataclysm", awaken:"Crimson Reversal", ultimate:"Scarlet Cataclysm",
    trade:"Strong counters, slower swings", stats:[1.12, 1.18, .96], chargeCost:14},
  {id:"stormbreaker", name:"Stormbreaker", color:"#68e5ff", passive:"chain", primary:"lightning",
    charge:"rush", signature:"tempest", awaken:"Thunderstep", ultimate:"Thousandfold Tempest",
    trade:"Mobile chains, reduced single-target force", stats:[.92, .96, 1.04], chargeCost:16},
  {id:"frostbound-oath", name:"Frostbound Oath", color:"#a2e9ff", passive:"slow",
    primary:"frost", charge:"barrier", signature:"stillness", awaken:"Winter's Grasp", ultimate:"Absolute Stillness",
    trade:"Control and defense, slower attacks", stats:[.95, 1.12, 1.02], chargeCost:16},
  {id:"celestial-verdict", name:"Celestial Verdict", color:"#ffe296", passive:"precision",
    primary:"radiant", charge:"lance", signature:"judgment", awaken:"Radiant Edge", ultimate:"Heavenfall Judgment",
    trade:"Precise ranged pressure, weaker close swings", stats:[.88, 1, 1.22], chargeCost:12},
  {id:"void-requiem", name:"Void Requiem", color:"#df9aff", passive:"risk",
    primary:"rift", charge:"pull", signature:"horizon", awaken:"Rift Cleave", ultimate:"Event Horizon",
    trade:"Grouped damage at low health, costly techniques", stats:[1.04, 1.08, 1.18], chargeCost:20},
];
const AWAKENING_BY_ID = Object.fromEntries(AWAKENING_PATHS.map(path => [path.id, path]));
const AWAKENING_RULES = {awakenLevel:3, ultimateLevel:6, awakenCost:24, ultimateCost:60,
  awakenTime:12, ultimateTime:7, cooldown:18, recovery:.8, chargeTime:.7, chargeCooldown:1.2};
function createAwakeningState(id = null) {
  return {id: AWAKENING_BY_ID[id] ? id : null, form:0, remaining:0, cooldown:0, recovery:0,
    chargeCooldown:0, stepCooldown:0, barrier:0, barrierTime:0, signatureUsed:false, lastHitTime:0, formProc:0, cosmetic:0, bursts:[], walls:[]};
}
function activeAwakening(player) { return AWAKENING_BY_ID[player.awakening?.id] || null; }
function tickAwakening(player, dt) {
  const a = player.awakening;
  if (!a) return;
  for (const key of ["cooldown","recovery","chargeCooldown","stepCooldown","barrierTime","lastHitTime","formProc"]) a[key] = Math.max(0, a[key] - dt);
  if (!a.barrierTime) a.barrier = 0;
  for (let i=a.walls.length-1;i>=0;i--) {
    a.walls[i].time-=dt; if(a.walls[i].time<=0) a.walls.splice(i,1);
  }
  if (a.form) {
    a.remaining = Math.max(0, a.remaining - dt);
    if (!a.remaining) endAwakening(player);
  }
}
function endAwakening(player) {
  const a = player.awakening;
  if (!a?.form) return false;
  a.bursts.length = 0; a.walls.length = 0; a.barrier = 0; a.barrierTime = 0;
  a.form = 0; a.remaining = 0; a.recovery = AWAKENING_RULES.recovery;
  a.cooldown = AWAKENING_RULES.cooldown; a.signatureUsed = false;
  return true;
}
function activateAwakening(player, ultimate = false) {
  const a = player.awakening;
  if (!activeAwakening(player) || player.health <= 0 || a.recovery > 0) return false;
  if (!ultimate && a.form) return endAwakening(player);
  const rules = AWAKENING_RULES, cost = ultimate ? rules.ultimateCost : rules.awakenCost;
  if (a.cooldown > 0 || player.energy < cost || (ultimate ? a.form !== 1 || player.level < rules.ultimateLevel :
    a.form !== 0 || player.level < rules.awakenLevel)) return false;
  player.energy -= cost; a.form = ultimate ? 2 : 1;
  a.remaining = ultimate ? rules.ultimateTime : rules.awakenTime;
  a.signatureUsed = false;
  return true;
}
function awakeningSwing(player, swing) {
  const path = activeAwakening(player);
  if (!path) return swing;
  if (swing.charged) {
    if (player.energy < path.chargeCost || player.awakening.chargeCooldown > 0) return null;
    player.energy -= path.chargeCost; player.awakening.chargeCooldown = AWAKENING_RULES.chargeCooldown;
  }
  const [damage, speed, reach] = path.stats;
  const risk = path.passive === "risk" && player.health < player.maxHealth * .5 ? 1.15 : 1;
  const precision = path.passive === "precision" && (swing.charged || swing.finisher) ? 1.08 : 1;
  const mastered = game.mastery.claimed[path.id]?.includes(4) && swing.charged ? 1.08 : 1;
  swing.damage = Math.round(swing.damage * damage * risk * precision * mastered * (player.awakening.form === 2 ? 1.12 : 1));
  swing.range *= reach;
  swing.path = path.id;
  swing.technique = swing.charged ? path.charge : path.primary;
  swing.form = player.awakening.form;
  // Speed is applied to the next attack interval, including equipment and skill bonuses.
  player.attackTimer = Math.max(.12, player.attackCooldown * speed);
  swing.duration *= speed; swing.remaining = swing.duration;
  return swing;
}

function awakeningColor(state) {
  const path = AWAKENING_BY_ID[state.id];
  if (!path) return null;
  if (state.cosmetic === 1) return "#e8f4ff";
  if (state.cosmetic === 2) return "#ffd8ef";
  return path.color;
}
