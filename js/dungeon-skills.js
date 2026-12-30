// Each branch has ten nodes. Cross-branch prerequisites connect the final tiers.
const SKILL_BRANCHES = ["Blade Master", "Spirit Master", "Shadow Master"];
const SKILL_DATA = [
  [["Edge Training","attack",2],["Long Edge","range",4],["Quick Draw","haste",.02],["Keen Eye","crit",.03],
   ["Heavy Edge","attack",3],["Reach","range",5],["Flow","haste",.03],["Execution","crit",.04],
   ["Master Edge","attack",5],["Perfect Cut","crit",.06]],
  [["Spirit Seed","blast",.04],["Spirit Economy","energyCost",1],["Deep Current","blast",.06],["Echo","counter",.04],
   ["Soul Focus","energyCost",2],["Star Bolt","blast",.08],["Spirit Guard","armor",.03],["Soul Harvest","healOnKill",2],
   ["Grand Echo","ultimate",5],["Star Crown","blast",.12]],
  [["Light Step","speed",.03],["Fox Step","dash",.03],["Shadow Guard","armor",.03],["Counterstep","counter",.06],
   ["Wind Run","speed",.04],["Silent Step","dash",.04],["Night Guard","armor",.04],["Return Fang","counter",.1],
   ["Phantom Rush","speed",.06],["Shadow Sovereign","dash",.08]],
];
const DUNGEON_SKILLS = SKILL_DATA.flatMap((branch, b) => branch.map(([name, stat, value], i) => {
  const requires = i === 0 ? [] : [b * 10 + Math.floor((i - 1) / 2)];
  if (i === 8) requires.push(((b + 1) % 3) * 10 + 2);
  return {id: b * 10 + i, branch: b, name, stat, value, requires, cost: i < 4 ? 1 : 2};
}));

function skillBonuses(unlocked) {
  const bonuses = {};
  for (const id of unlocked) {
    const skill = DUNGEON_SKILLS[id];
    if (skill) bonuses[skill.stat] = (bonuses[skill.stat] || 0) + skill.value;
  }
  return bonuses;
}

function purchaseDungeonSkill(dungeon, player, id) {
  const skill = DUNGEON_SKILLS[id];
  if (!skill || dungeon.skills.includes(id) || dungeon.skillPoints < skill.cost ||
    !skill.requires.every(required => dungeon.skills.includes(required))) return false;
  dungeon.skillPoints -= skill.cost;
  dungeon.skills.push(id);
  if (typeof game !== "undefined" && game.dungeon === dungeon) recordDungeonEvent("skill");
  player.skillBonuses = skillBonuses(dungeon.skills);
  player.applyBladeStats();
  if (typeof game !== "undefined" && game.dungeon === dungeon) saveDungeonCheckpoint();
  return true;
}

function drawDungeonSkills(context) {
  const skill = DUNGEON_SKILLS[game.skillSelection];
  context.save();
  context.fillStyle = "rgba(41,45,50, .98)"; context.fillRect(65, 25, 830, 490);
  context.fillStyle = "#f4f1e8"; context.font = "bold 24px Georgia, serif"; context.textAlign = "left";
  context.fillText("Skill tree · " + game.dungeon.skillPoints + " points", 95, 62);
  context.font = "15px sans-serif";
  for (let b = 0; b < 3; b++) {
    context.fillStyle = "#f2d190"; context.fillText(SKILL_BRANCHES[b], 100 + b * 255, 100);
    for (let i = 0; i < 10; i++) {
      const node = DUNGEON_SKILLS[b * 10 + i], y = 134 + i * 30;
      if (node.id === skill.id) { context.fillStyle = "#31264c"; context.fillRect(94 + b * 255, y - 20, 245, 27); }
      context.fillStyle = game.dungeon.skills.includes(node.id) ? "#86efac" : "#cbd5e1";
      context.fillText(node.name, 100 + b * 255, y);
    }
  }
  context.fillStyle = "#f8fafc";
  context.fillText(skill.name + " · " + skill.stat + " +" + skill.value + " · Cost " + skill.cost, 100, 455);
  context.fillText("Requires: " + (skill.requires.map(id => DUNGEON_SKILLS[id].name).join(", ") || "None"), 100, 478, 750);
  context.fillStyle = "#a5f3fc"; context.fillText("Arrows select · Enter purchase · Y / Escape close", 100, 501);
  context.restore();
}
