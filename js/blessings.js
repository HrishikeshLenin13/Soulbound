// Stack limits and bounded formulas keep repeated blessings useful in Endless.
const UPGRADE_OPTIONS = [
  ["power", "Keen edge", "common", 5, "+4 sword damage"],
  ["vitality", "Iron spirit", "common", 5, "+20 maximum health and heal 20"],
  ["swift", "Wind step", "common", 4, "+12 movement speed"],
  ["focus", "Spirit well", "common", 4, "+20 maximum spirit and refill"],
  ["flux", "Flux blade", "common", 5, "+8 blast damage"],
  ["stride", "Shadow stride", "common", 4, "Dash recharges 10% faster"],
  ["siphon", "Soul siphon", "common", 4, "+4 spirit on defeat"],
  ["resonance", "Resonant edge", "rare", 3, "+15% finisher damage"],
  ["precision", "Keen sight", "common", 4, "+6% critical chance"],
  ["ruin", "Ruin mark", "rare", 3, "+25% critical damage"],
  ["charge", "Gathering force", "common", 3, "+20% charged strike damage"],
  ["quickcharge", "Still breath", "common", 3, "Charge attacks 15% faster"],
  ["evasion", "Fox step", "common", 3, "+20 ms perfect dodge window"],
  ["counter", "Returning fang", "rare", 3, "+25% counterattack damage"],
  ["armor", "Spirit armor", "common", 4, "Reduce incoming damage by 6%"],
  ["thorns", "Thorn mantle", "rare", 3, "Reflect 8 damage to nearby attackers when hurt"],
  ["mend", "Second wind", "common", 4, "Heal 3 on defeat"],
  ["rest", "Quiet sanctuary", "common", 3, "Heal 5 after each wave"],
  ["economy", "Hollow vessel", "common", 3, "Blasts cost 2 less spirit"],
  ["blastcrit", "Star fracture", "rare", 3, "Blasts deal 15% more damage"],
  ["surge", "Surging blade", "common", 3, "Gain 2 spirit per sword hit"],
  ["ultimate", "Heaven's echo", "rare", 2, "Ultimate costs 10 less spirit"],
  ["ember", "Ember oath", "common", 3, "Sword hits burn for 3 damage per second"],
  ["burnamp", "Wildfire", "rare", 3, "+40% burn damage", "ember"],
  ["frost", "Frost oath", "common", 3, "Sword hits slow enemies by 15%"],
  ["shatter", "Shatter", "rare", 3, "+20% damage against slowed enemies", "frost"],
  ["storm", "Storm oath", "rare", 3, "Sword hits chain for 8 damage"],
  ["conduit", "Storm conduit", "rare", 3, "+6 chain damage", "storm"],
  ["risk", "Blood pact", "rare", 3, "+18% sword damage, lose 12 maximum health"],
  ["fury", "Last stand", "rare", 3, "+20% damage below half health"],
  ["ward", "Dawn ward", "rare", 3, "Prevent 10 damage on the first hit each wave"],
  ["harvest", "Harvest moon", "rare", 3, "+15% experience on defeat"],
  ["tempest", "Tempest heart", "legendary", 1, "Perfect dodges restore 25 spirit", "evasion"],
  ["inferno", "Inferno heart", "legendary", 1, "Burning enemies explode on defeat", "ember"],
  ["glacier", "Glacier heart", "legendary", 1, "Slowed enemies take 30% more finisher damage", "frost"],
  ["thunder", "Thunder heart", "legendary", 1, "Chain strikes reach two extra targets", "storm"],
].map(([id, label, rarity, max, description, requires]) => ({ id, label, rarity, max, description, requires }));

function chooseUpgrades(player = game.player, random = offerRandom) {
  const pool = UPGRADE_OPTIONS.filter(option =>
    (player.upgrades[option.id] || 0) < option.max &&
    (!option.requires || player.upgrades[option.requires]));
  const choices = [];
  while (choices.length < 3 && pool.length) {
    const roll = random();
    const rarity = roll < 0.08 ? "legendary" : roll < 0.36 ? "rare" : "common";
    const eligible = pool.filter(option => option.rarity === rarity);
    const selection = eligible.length ? eligible[Math.floor(random() * eligible.length)] :
      pool[Math.floor(random() * pool.length)];
    choices.push(selection);
    pool.splice(pool.indexOf(selection), 1);
  }
  return choices;
}

function applyUpgrade(player, upgrade) {
  if (!upgrade || (player.upgrades[upgrade.id] || 0) >= upgrade.max) return false;
  if (upgrade.requires && !player.upgrades[upgrade.requires]) return false;
  player.upgrades[upgrade.id] = (player.upgrades[upgrade.id] || 0) + 1;
  if (upgrade.id === "vitality") {
    player.maxHealth += 20;
    player.health = Math.min(player.maxHealth, player.health + 20);
  }
  if (upgrade.id === "swift") player.speed += 12;
  if (upgrade.id === "focus") {
    player.maxEnergy += 20;
    player.gainEnergy(20);
  }
  if (upgrade.id === "risk") {
    player.maxHealth = Math.max(40, player.maxHealth - 12);
    player.health = Math.min(player.health, player.maxHealth);
  }
  player.applyBladeStats();
  return true;
}
