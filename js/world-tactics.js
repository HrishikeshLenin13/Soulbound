// Formation slots spread melee approaches around the player. Ranged units keep their own spacing.
const formationTargetScratch={x:0,y:0};
function worldFormationTarget(enemy,player,out={}) {
  if(!Number.isInteger(enemy.formationSlot)||["orbit","spitter"].includes(enemy.type))return player;
  const angle=enemy.formationSlot*Math.PI*2/(enemy.formationCount||6);
  const radius=enemy.attackRange*.68;
  out.x=Math.max(enemy.radius,Math.min(GAME_WIDTH-enemy.radius,player.x+Math.cos(angle)*radius));
  out.y=Math.max(enemy.radius,Math.min(GAME_HEIGHT-enemy.radius,player.y+Math.sin(angle)*radius));
  return out;
}
function createWorldConduits(wave) {
  return [{x:wave%2?240:720,y:180,radius:19,health:2},
    {x:wave%2?720:240,y:360,radius:19,health:2}];
}
function hitWorldConduits(swing,player,world) {
  const r=game.worldRun;if(r?.kind!=="campaign"||!swing?.hitIds)return;
  for(const conduit of r.conduits||[]){
    if(!conduit.health||swing.hitIds.has(conduit)||!checkSwordHit(swing,conduit,player))continue;
    swing.hitIds.add(conduit);conduit.health--;
    if(conduit.health===0){
      player.gainEnergy(8);
      for(const e of world.enemies)if(e.alive&&Math.hypot(e.x-conduit.x,e.y-conduit.y)<100)
        resolveHit({damage:24,hitIds:new Set()},e,player,world);
      spawnParticles(game.particles,conduit.x,conduit.y,14,"#67e8f9");
      game.bannerText="Conduit burst";game.bannerTime=1;
    }
  }
}
function drawWorldConduits(ctx) {
  const r=game.worldRun;if(r?.kind!=="campaign")return;
  ctx.save();ctx.strokeStyle="#67e8f9";ctx.lineWidth=2;
  for(const c of r.conduits||[])if(c.health){
    ctx.beginPath();ctx.moveTo(c.x,c.y-18);ctx.lineTo(c.x+13,c.y);ctx.lineTo(c.x,c.y+18);ctx.lineTo(c.x-13,c.y);ctx.closePath();
    ctx.stroke();ctx.fillStyle="#67e8f9";ctx.font="11px sans-serif";ctx.textAlign="center";ctx.fillText(String(c.health),c.x,c.y+4);
  }
  ctx.restore();
}
