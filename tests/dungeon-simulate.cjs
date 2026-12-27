// Deterministic input-policy simulations. These estimates do not replace human playtests.
const {createGame} = require("./harness.cjs");
const seeds = (process.argv.slice(2).map(Number));
if (!seeds.length) seeds.push(42, 73, 101);
if (seeds.some(seed => !Number.isSafeInteger(seed))) throw Error("Supply integer seeds");
const simulation = `(build => {
  game.runType = "dungeon"; resetRun(SEED);
  settings.volume = 0;
  const priority = {
    blade: ["power","resonance","precision","mend","vitality","armor"],
    spirit: ["flux","siphon","focus","storm","conduit","mend","vitality"],
    guard: ["vitality","armor","mend","swift","power","ward"]
  }[build];
  const damageBySource = {}, roomStats = {}, visited = new Set(), phases = new Set();
  let damage = 0, hits = 0, steps = 0, lastRoom = -1, readyDoor = false, path = null, lastAction = 0;
  const p = game.player, originalDamage = p.takeDamage.bind(p);
  p.takeDamage = (amount, source = "unknown") => {
    const before = p.health, applied = originalDamage(amount, source);
    if (applied) { const loss = before - p.health; damage += loss; hits++;
      damageBySource[source] = (damageBySource[source] || 0) + loss;
      const type = currentDungeonRoom().type;
      if (roomStats[type]) roomStats[type].damage += loss; }
    return applied;
  };
  function clearLine(room, target) {
    const steps = Math.max(1, Math.ceil(Math.hypot(target.x-p.x,target.y-p.y) / 2));
    for (let i=0; i<=steps; i++) {
      const f = i / steps;
      if (dungeonCircleBlocked(room,p.x+(target.x-p.x)*f,p.y+(target.y-p.y)*f,p.radius)) return false;
    }
    return true;
  }
  function waypoint(room, target) {
    if (clearLine(room,target)) return target;
    const cols=DUNGEON_COLS, rows=DUNGEON_ROWS, tile=DUNGEON_TILE;
    const sx=Math.floor(p.x/tile), sy=Math.floor(p.y/tile), start=sy*cols+sx;
    const queue=[start], parent=new Int32Array(cols*rows).fill(-1); parent[start]=start;
    let best=start, distance=Infinity;
    for (let i=0;i<queue.length;i++) {
      const n=queue[i], x=n%cols, y=Math.floor(n/cols);
      const dist=Math.hypot((x+.5)*tile-target.x,(y+.5)*tile-target.y);
      if(dist<distance){distance=dist;best=n;}
      for(const dir of DUNGEON_DIRECTIONS){
        const nx=x+dir.dx,ny=y+dir.dy,next=ny*cols+nx;
        if(nx<0||ny<0||nx>=cols||ny>=rows||parent[next]!==-1||
          dungeonCircleBlocked(room,(nx+.5)*tile,(ny+.5)*tile,(nx===1||ny===1||nx===cols-2||ny===rows-2)?p.radius+.1:p.radius+4))continue;
        parent[next]=n;queue.push(next);
      }
    }
    while(parent[best]!==start&&best!==start&&parent[best]>=0)best=parent[best];
    const next={x:(best%cols+.5)*tile,y:(Math.floor(best/cols)+.5)*tile};
    return clearLine(room,next)?next:{x:(sx+.5)*tile,y:(sy+.5)*tile};
  }
  function doorToFinal(room) {
    const queue=[room.id], first=new Map([[room.id,null]]);
    for(let i=0;i<queue.length;i++){
      const id=queue[i];
      if(id===game.dungeon.final)return first.get(id);
      for(const [dir,next] of Object.entries(game.dungeon.rooms[id].doors)){
        if(first.has(next))continue;
        first.set(next,id===room.id?dir:first.get(id));queue.push(next);
      }
    }
  }
  const doors={north:{x:495,y:18},south:{x:495,y:522},west:{x:18,y:285},east:{x:942,y:285}};
  while(steps<18000&&!["victory","gameover"].includes(game.mode)){
    if(game.mode==="upgrade"){
      const choices=[...game.choices].sort((a,b)=>(priority.includes(a.id)?priority.indexOf(a.id):99)-
        (priority.includes(b.id)?priority.indexOf(b.id):99));
      applyUpgrade(p,choices[0]);game.mode="playing";continue;
    }
    const room=currentDungeonRoom();visited.add(room.id);
    if (!roomStats[room.type]) roomStats[room.type] = {seconds: 0, damage: 0};
    roomStats[room.type].seconds += 1 / 60;
    if(room.id!==lastRoom){
      lastRoom=room.id;readyDoor=false;path=null;
      if(!room.locked){
        const d=game.dungeon;
        for(let i=d.inventory.bag.length-1;i>=0;i--){
          const item=ITEM_BY_ID[d.inventory.bag[i]];
          if(item.slot==="sword"&&!d.inventory.equipped.sword) equipInventoryItem(d.inventory,i);
        }
        applyDungeonEquipment(p,d.inventory);
        for(const skill of (build==="spirit"?[10,11,12]:build==="guard"?[20,21,22]:[0,1,2]))
          purchaseDungeonSkill(d,p,skill);
      }
    }
    if(p.health<p.maxHealth-25){
      const i=game.dungeon.inventory.bag.findIndex(id=>ITEM_BY_ID[id]?.stats.heal);
      if(i>=0)useInventoryItem(game.dungeon.inventory,i,p);
    }
    let nearest=null,dist=Infinity;
    for(const e of game.enemies){
      if(e.type==="boss")phases.add(e.phase);
      const d=Math.hypot(e.x-p.x,e.y-p.y);
      if(e.alive&&d<dist){nearest=e;dist=d;}
    }
    let target,dx=0,dy=0;
    if(nearest){
      target=nearest;mouse.x=nearest.x;mouse.y=nearest.y;mouse.down=true;
      if(p.canTransform())transformWeapon(p);
      if(steps-lastAction>50){
        if(p.energy>=80)castUltimate(p,game.enemies,worldState());
        else if(dist>p.swordRange)castEnergyBlast(p,mouse.x,mouse.y,game.projectiles);
        lastAction=steps;
      }
      if(dist<p.swordRange*.85&&dungeonLineClear(room,p.x,p.y,target.x,target.y)){
        const angle=Math.atan2(target.y-p.y,target.x-p.x);
        dx=-Math.sin(angle)*.7;dy=Math.cos(angle)*.7;
        if(dist<28){dx-=Math.cos(angle)*.6;dy-=Math.sin(angle)*.6;}
      }
    }else{
      mouse.down=false;
      if(room.locked&&room.type==="puzzle"){
        target=DUNGEON_SIGILS[room.feature.sequence[room.feature.progress]];
        if(Math.hypot(p.x-target.x,p.y-target.y)<35)interactDungeon();
      }else{
        if(Math.hypot(p.x-495,p.y-285)<24)readyDoor=true;
        target=readyDoor?doors[doorToFinal(room)]:{x:495,y:285};
      }
    }
    if(!dx&&!dy&&target){
      if(!path||steps%2===0)path=waypoint(room,target);
      const len=Math.hypot(path.x-p.x,path.y-p.y)||1;
      dx=(path.x-p.x)/len;dy=(path.y-p.y)/len;
    }
    keys.d=dx>.28;keys.a=dx<-.28;keys.s=dy>.28;keys.w=dy<-.28;
    if(nearest&&dist<85&&p.dashCooldown<=0&&p.invulnTimer<=0)dash(p,keys);
    updatePlaying(1/60);steps++;
  }
  return {build,seed:SEED,mode:steps >= 18000 ? "timeout" : game.mode,rooms:visited.size,seconds:+(steps/60).toFixed(1),
    level:p.level,health:Math.round(p.health),damage:Math.round(damage),hits,
    damageBySource, roomStats: Object.fromEntries(Object.entries(roomStats).map(([type, stat]) =>
      [type, {seconds: +stat.seconds.toFixed(1), damage: Math.round(stat.damage)}])),
    phases:[...phases],score:game.score,upgrades:p.upgrades};
})`;
const results = [];
for (const seed of seeds) for (const build of ["blade", "spirit", "guard"]) {
  const game = createGame(seed);
  const result = game.run(simulation.replaceAll("SEED", String(seed)) + "(" + JSON.stringify(build) + ")");
  results.push(result);
  console.log(JSON.stringify(result));
}
const loot = createGame(123);
console.log("Loot distribution:", loot.run(`[1,8,15].map(depth=>{
  const random=dungeonRandom(123), counts=[0,0,0,0,0];
  for(let i=0;i<20000;i++)counts[ITEM_BY_ID[rollDungeonLoot(random,depth)].rarity]++;
  return {depth,counts};
})`));

console.log("Build summary:", ["blade", "spirit", "guard"].map(build => {
  const runs = results.filter(r => r.build === build);
  const mean = key => +(runs.reduce((sum, r) => sum + r[key], 0) / runs.length).toFixed(1);
  return {build, wins: runs.filter(r => r.mode === "victory").length, runs: runs.length,
    meanSeconds: mean("seconds"), meanDamage: mean("damage"), meanLevel: mean("level")};
}));
console.log("Finisher stress:", loot.run(`(() => {
  game.runType = "classic"; resetRun(1);
  const p = game.player;
  p.bladeStage = "Eternal Blade"; p.applyBladeStats();
  function sample(stacked) {
    p.upgrades = stacked ? {risk:3, fury:3, resonance:3, precision:4, ruin:3} : {};
    p.health = p.maxHealth * .49;
    let sum = 0, max = 0;
    for (let i=0; i<10000; i++) {
      p.swing = null; p.attackTimer = 0; p.chainTimer = .4; p.attackChain = 2;
      const hit = swordAttack(p, p.x + 50, p.y);
      sum += hit.damage; max = Math.max(max, hit.damage);
    }
    return {mean: +(sum / 10000).toFixed(1), max};
  }
  return {base: sample(false), stacked: sample(true)};
})()`));
