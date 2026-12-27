const assert=require("node:assert/strict");
const {createGame}=require("./harness.cjs");
const {run}=createGame(12);
assert.equal(run(`(() => {
  game.runType="dungeon";resetRun(12);
  const p=game.player,d=game.dungeon;
  p.awakening=createAwakeningState("stormbreaker");
  const base=p.damage;
  addInventoryItem(d.inventory,"ember-katana");
  equipInventoryItem(d.inventory,2);applyDungeonEquipment(p,d.inventory);
  d.skillPoints=10;purchaseDungeonSkill(d,p,0);
  if(p.damage!==base+8)return false;
  p.level=6;p.energy=100;
  if(!activateAwakening(p)||!activateAwakening(p,true))return false;
  const s=swordAttack(p,p.x+50,p.y);
  if(s.damage<=base||s.form!==2)return false;
  p.awakening.passiveCooldown=1.3;
  saveDungeonCheckpoint();returnToTitle();
  if(!restoreDungeonCheckpoint())return false;
  return game.player.damage===base+8 && game.player.awakening.passiveCooldown===1.3 &&
    game.player.awakening.form===2 && game.dungeon.skills.includes(0);
})()`),true);
assert.equal(run(`(() => {
  game.runType="classic";resetRun(12);
  const p=game.player;
  for(const path of AWAKENING_PATHS){
    p.awakening=createAwakeningState(path.id);p.level=6;p.energy=100;
    const enemy=new Enemy(p.x+30,p.y,"brute",1);enemy.spawnDelay=0;
    game.enemies=[enemy];
    for(let form=0;form<3;form++){
      p.swing=null;p.attackTimer=0;p.energy=100;p.awakening.chargeCooldown=0;
      if(form&&!activateAwakening(p,form===2))return false;
      const before=p.energy;
      const attack=swordAttack(p,enemy.x,enemy.y,true);
      if(!attack||attack.form!==form||attack.damage<=0||p.energy!==before-path.chargeCost)return false;
    }
  }
  return true;
})()`),true);
assert.equal(run(`(() => {
  game.runType="classic";resetRun(12);const p=game.player;
  p.awakening=createAwakeningState("celestial-verdict");p.level=8;p.bladeStage="Eternal Blade";p.energy=100;
  p.applyBladeStats();castEnergyBlast(p,p.x+100,p.y,game.projectiles);
  const e=new Enemy(p.x+40,p.y,"brute",1);e.spawnDelay=0;game.enemies=[e];
  for(const shot of game.projectiles){shot.x=e.x;shot.y=e.y;}
  resolveProjectileHits(game.projectiles,[e],p,worldState());
  return game.mastery.progress["celestial-verdict"].ranged===1;
})()`),true);
console.log("All forms, equipment, skills, checkpoint cooldowns and ranged deduplication passed.");
