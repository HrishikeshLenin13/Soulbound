// Three-floor expeditions use a separate checkpoint from the original dungeon.
const EXPEDITION_KEY="soulbound-expedition-v1";
const EXPEDITION_FLOORS=3;
function expeditionFloorSeed(seed,floor) {return (seed^Math.imul(floor+1,0x9e3779b9))>>>0;}
function expeditionCode(seed,algorithm) {
  return "WB1-"+(seed>>>0).toString(16).padStart(8,"0").toUpperCase()+"-"+(algorithm==="loops"?"K":"T");
}
function parseExpeditionCode(code) {
  const m=/^WB1-([0-9a-f]{8})-([KT])$/i.exec(String(code||"").trim());
  return m?{seed:parseInt(m[1],16)>>>0,algorithm:m[2].toUpperCase()==="K"?"loops":"tree"}:null;
}
function createExpeditionFloor(seed,floor,algorithm) {
  const floorSeed=expeditionFloorSeed(seed,floor),d=createDungeon(floorSeed);
  if(algorithm==="loops"){
    // Kruskal's algorithm produces a different spanning tree from the depth-first vault.
    const random=dungeonRandom(floorSeed^0x741c),parent=d.rooms.map(r=>r.id),edges=[];
    const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
    for(const r of d.rooms){
      r.doors={};
      if(r.x<3)edges.push([r.id,r.id+1,"east","west"]);
      if(r.y<3)edges.push([r.id,r.id+4,"south","north"]);
    }
    shuffleDungeon(edges,random);
    for(const [a,b,forward,back] of edges){
      const ra=root(a),rb=root(b);
      if(ra!==rb||random()<.38){
        parent[ra]=rb;d.rooms[a].doors[forward]=b;d.rooms[b].doors[back]=a;
      }
    }
    const queue=[0],seen=new Set([0]);
    for(let i=0;i<queue.length;i++)for(const n of Object.values(d.rooms[queue[i]].doors))
      if(!seen.has(n)){seen.add(n);queue.push(n);}
    d.final=queue[queue.length-1];
    const types=shuffleDungeon(["elite","treasure","sanctuary","trap","merchant","puzzle","combat","combat","combat","combat","elite","trap","treasure","combat"],random);
    let n=0;
    for(const r of d.rooms){
      r.type=r.id===0?"sanctuary":r.id===d.final?"boss":types[n++];
      r.tiles=buildDungeonTiles(r.doors,random);
    }
  }
  // Put the key in an immediately reachable room for every generated layout.
  const puzzle=d.rooms.find(r=>r.type==="puzzle");
  const neighbor=Object.values(d.rooms[0].doors).map(id=>d.rooms[id]).find(r=>r.id!==d.final);
  if(puzzle&&neighbor&&puzzle!==neighbor)[puzzle.type,neighbor.type]=[neighbor.type,puzzle.type];
  d.secretRoom=d.rooms.find(r=>r.type==="treasure"&&r.id!==0)?.id??-1;
  d.expeditionKey=false;
  return d;
}
function startExpedition(seed,algorithm="tree") {
  game.expedition={seed:seed>>>0,algorithm:algorithm==="loops"?"loops":"tree",floor:0};
  game.runType="dungeon";resetRun(expeditionFloorSeed(game.expedition.seed,0));return true;
}
function advanceExpeditionFloor() {
  const e=game.expedition;if(!e||e.floor>=EXPEDITION_FLOORS-1)return false;
  const old=game.dungeon;e.floor++;
  const d=createExpeditionFloor(e.seed,e.floor,e.algorithm);
  d.gold=old.gold;d.inventory=old.inventory;d.skills=old.skills;d.skillPoints=old.skillPoints;
  d.quests=old.quests;d.lootRoll=old.lootRoll;d.shops={};d.camera={x:0,y:0,zoom:1,time:0};
  game.dungeon=d;game.player.x=480;game.player.y=270;
  game.player.velocity.x=0;game.player.velocity.y=0;game.player.dashTimer=0;
  game.player.health=Math.min(game.player.maxHealth,game.player.health+25);
  game.player.gainEnergy(25);enterDungeonRoom(0,null);
  game.bannerText="Expedition · floor "+(e.floor+1);game.bannerTime=2;
  return true;
}
function expeditionDoorAllowed(target) {
  const d=game.dungeon;
  return !game.expedition||d.expeditionKey||(target!==d.final&&target!==d.secretRoom);
}
function expeditionMenuKey(key) {
  if(game.mode==="title"&&key==="6"){
    game.mode="expedition-setup";game.expeditionSetup={seed:Date.now()>>>0,algorithm:"tree"};return true;
  }
  if(game.mode==="title"&&key==="7"&&game.hasExpeditionSave){restoreDungeonCheckpoint(true);return true;}
  if(game.mode!=="expedition-setup")return false;
  const s=game.expeditionSetup;
  if(key==="escape")game.mode="title";
  if(key==="arrowleft"||key==="arrowright")s.algorithm=s.algorithm==="tree"?"loops":"tree";
  if(key==="n")s.seed=(s.seed+1)>>>0;
  if(key==="c"&&typeof window.prompt==="function"){
    const parsed=parseExpeditionCode(window.prompt("Paste an expedition code"));
    if(parsed){s.seed=parsed.seed;s.algorithm=parsed.algorithm;}
  }
  if(key==="enter")startExpedition(s.seed,s.algorithm);
  return true;
}
function drawExpeditionSetup(ctx) {
  const s=game.expeditionSetup;
  drawOverlay(ctx,"Vault expedition",["Three floors · collect each seal key",
    expeditionCode(s.seed,s.algorithm)+" · "+s.algorithm,
    "Arrows · layout  /  N · new seed  /  C · paste code",
    "Enter · descend  /  Esc · title"],"#e3c99a");
}
