const assert = require("node:assert/strict");
const {createGame} = require("./harness.cjs");
const {run} = createGame(17);
assert.equal(run(`(() => {
  game.runType = "classic"; resetRun(17);
  const effects = {
    attack: p => p.damage,
    range: p => p.swordRange,
    haste: p => -p.attackCooldown,
    blast: p => p.blastDamage,
    speed: p => { p.velocity.x = 0; p.update({d:true}, {x:0,y:0}, canvas, 1/60); return p.velocity.x; },
    dash: p => { dash(p, {}); return -p.dashCooldown; },
    energyCost: p => { p.energy = 100; castEnergyBlast(p, 200, 100, []); return p.energy; },
    ultimate: p => { p.energy = 100; castUltimate(p, [], worldState()); return p.energy; },
    armor: p => { p.invulnTimer = 0; p.takeDamage(50); return p.health; },
    crit: p => { combatRandom = () => .065; return Number(swordAttack(p, 200, 100).critical); },
    counter: p => { combatRandom = () => .99; p.counterTimer = 1; return swordAttack(p, 200, 100).damage; },
    healOnKill: p => {
      p.health = 50;
      const target = new Enemy(100, 100, "hunter", 1);
      awardDefeat(target, p, worldState()); return p.health;
    }
  };
  for (const skill of DUNGEON_SKILLS) {
    const a = new Player(100, 100), b = new Player(100, 100);
    a.invulnTimer = b.invulnTimer = 0;
    b.skillBonuses = skillBonuses([skill.id]); b.applyBladeStats();
    const effect = effects[skill.stat];
    if (!effect) return false;
    const before = effect(a), after = effect(b);
    if (!(after > before)) throw Error(skill.name + " has no effect: " + before + " / " + after);
  }
  return true;
})()`), true);
console.log("All 30 dungeon skill effects passed.");
