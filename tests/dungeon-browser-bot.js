// Drives the actual input handlers and fixed-step game loop. No teleports or stat edits.
function playDungeonBrowserRun() {
  const originalRandom = Math.random;
  try { return runDungeonBrowserBot(); }
  finally { Math.random = originalRandom; }
}
function runDungeonBrowserBot() {
  let randomState = 7;
  Math.random = () => {
    randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  const sendKey = (type, key) => window.dispatchEvent(new KeyboardEvent(type, {key}));
  const tap = key => { sendKey("keydown", key); sendKey("keyup", key); };
  returnToTitle(); tap("4"); tap("Enter");
  resetRun(42); // Reproducible generation, with normal starting stats.
  const held = new Set();
  function move(dx, dy) {
    const wanted = new Set();
    if (dx > .28) wanted.add("d");
    if (dx < -.28) wanted.add("a");
    if (dy > .28) wanted.add("s");
    if (dy < -.28) wanted.add("w");
    for (const key of held) if (!wanted.has(key)) { sendKey("keyup", key); held.delete(key); }
    for (const key of wanted) if (!held.has(key)) { sendKey("keydown", key); held.add(key); }
  }
  function aim(x, y, attacking) {
    const rect = canvas.getBoundingClientRect(), cam = game.dungeon.camera;
    const point = {clientX: rect.left + (x - cam.x) * cam.zoom * rect.width / canvas.width,
      clientY: rect.top + (y - cam.y) * cam.zoom * rect.height / canvas.height, button: 0};
    canvas.dispatchEvent(new MouseEvent("mousemove", point));
    if (attacking && !mouse.down) canvas.dispatchEvent(new MouseEvent("mousedown", point));
    if (!attacking && mouse.down) window.dispatchEvent(new MouseEvent("mouseup", point));
  }
  function clearLine(room, p, target) {
    const steps = Math.max(1, Math.ceil(Math.hypot(target.x - p.x, target.y - p.y) / 2));
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      if (dungeonCircleBlocked(room, p.x + (target.x - p.x) * f, p.y + (target.y - p.y) * f, p.radius)) return false;
    }
    return true;
  }
  function waypoint(room, p, target) {
    if (clearLine(room, p, target)) return target;
    const cols = DUNGEON_COLS, rows = DUNGEON_ROWS, tile = DUNGEON_TILE;
    const sx = Math.floor(p.x / tile), sy = Math.floor(p.y / tile);
    const start = sy * cols + sx, queue = [start], parent = new Int32Array(cols * rows).fill(-1);
    parent[start] = start;
    let best = start, bestDistance = Infinity;
    for (let i = 0; i < queue.length; i++) {
      const n = queue[i], x = n % cols, y = Math.floor(n / cols);
      const distance = Math.hypot((x + .5) * tile - target.x, (y + .5) * tile - target.y);
      if (distance < bestDistance) { bestDistance = distance; best = n; }
      for (const d of DUNGEON_DIRECTIONS) {
        const nx = x + d.dx, ny = y + d.dy, next = ny * cols + nx;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || parent[next] !== -1 ||
          dungeonCircleBlocked(room, (nx + .5) * tile, (ny + .5) * tile, (nx === 1 || ny === 1 || nx === cols - 2 || ny === rows - 2) ? p.radius + .1 : p.radius + 4)) continue;
        parent[next] = n; queue.push(next);
      }
    }
    while (parent[best] !== start && best !== start && parent[best] >= 0) best = parent[best];
    const bx = best % cols, by = Math.floor(best / cols);
    const next = {x: (bx + .5) * tile, y: (by + .5) * tile};
    if (!clearLine(room, p, next)) return {x: (sx + .5) * tile, y: (sy + .5) * tile};
    return next;
  }
  function nextDoor(room) {
    const queue = [room.id], first = new Map([[room.id, null]]);
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i];
      if (id === game.dungeon.final) return first.get(id);
      for (const [direction, next] of Object.entries(game.dungeon.rooms[id].doors)) {
        if (first.has(next)) continue;
        first.set(next, id === room.id ? direction : first.get(id)); queue.push(next);
      }
    }
    throw Error("No path to boss");
  }
  const doors = {north: {x: 495, y: 18}, south: {x: 495, y: 522},
    west: {x: 18, y: 285}, east: {x: 942, y: 285}};
  const visited = new Set(), trace = [];
  let steps = 0, path = null, lastRoom = -1, lastAction = 0, readyDoor = false;
  while (steps < 180000 && !["victory", "gameover"].includes(game.mode)) {
    if (game.mode === "upgrade") {
      const priority = ["mend", "armor", "vitality", "power", "siphon", "swift", "storm"];
      const choices = game.choices.map((choice, index) => ({index, rank: priority.indexOf(choice.id)}));
      choices.sort((a, b) => (a.rank < 0 ? 99 : a.rank) - (b.rank < 0 ? 99 : b.rank));
      tap(String(choices[0].index + 1)); continue;
    }
    if (game.mode !== "playing") throw Error("Dungeon bot unexpected mode " + game.mode);
    const p = game.player, room = currentDungeonRoom();
    if (p.health < p.maxHealth - 25) {
      const tonic = game.dungeon.inventory.bag.findIndex(id => ITEM_BY_ID[id]?.stats.heal);
      if (tonic >= 0) {
        tap("i");
        for (let i = 0; i < tonic; i++) tap("ArrowDown");
        tap("Enter"); tap("i"); held.clear();
      }
    }
    visited.add(room.id);
    if (room.id !== lastRoom) { lastRoom = room.id; path = null; readyDoor = false; }
    let nearest = null, dist = Infinity;
    for (const enemy of game.enemies) {
      const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      if (enemy.alive && d < dist) { nearest = enemy; dist = d; }
    }
    let target, attack = false;
    if (nearest) {
      attack = true; target = nearest;
      if (steps - lastAction > 100) {
        if (p.energy >= 80) tap("r");
        else if (p.energy >= p.blastCost && dist > p.swordRange) tap("q");
        lastAction = steps;
      }
      if (p.canTransform()) tap("e");
    } else if (room.locked && room.type === "puzzle") {
      target = DUNGEON_SIGILS[room.feature.sequence[room.feature.progress]];
      if (Math.hypot(p.x - target.x, p.y - target.y) < 35) { tap("f"); path = null; }
    } else {
      const door = nextDoor(room);
      if (!door) throw Error("No exit from final room");
      if (Math.hypot(p.x - 495, p.y - 285) < 24) readyDoor = true;
      target = readyDoor ? doors[door] : {x: 495, y: 285};
    }
    if (attack) aim(nearest.x, nearest.y, true);
    else aim(p.x + 1, p.y, false);
    let dx = 0, dy = 0;
    if (attack && dist < p.swordRange * .85 && dungeonLineClear(room, p.x, p.y, target.x, target.y)) {
      const angle = Math.atan2(target.y - p.y, target.x - p.x);
      dx = -Math.sin(angle) * .7; dy = Math.cos(angle) * .7;
      if (dist < 28) { dx -= Math.cos(angle) * .6; dy -= Math.sin(angle) * .6; }
    } else {
      if (!path || steps % 4 === 0) path = waypoint(room, p, target);
      const length = Math.hypot(path.x - p.x, path.y - p.y) || 1;
      dx = (path.x - p.x) / length; dy = (path.y - p.y) / length;
    }
    if (steps % 120 === 0) {
      trace.push([room.id, room.type, Math.round(p.health), Math.round(p.energy), nearest?.type, Math.round(dist), nearest?.health, p.bladeStage, [p.x,p.y,nearest?.x,nearest?.y,path?.x,path?.y,dx,dy].map(Math.round)]);
      if (trace.length > 12) trace.shift();
    }
    move(dx, dy);
    if (nearest && dist < 85 && p.dashCooldown <= 0 && p.invulnTimer <= 0) tap(" ");
    updatePlaying(1 / 120);
    steps++;
  }
  move(0, 0); aim(game.player.x + 1, game.player.y, false);
  if (game.mode !== "victory") throw Error("Dungeon " + game.mode + " at room " + game.dungeon.current +
    " after " + steps + " steps, HP " + game.player.health.toFixed(1) + ", enemies " + game.enemies.length + " trace " + JSON.stringify(trace));
  return {steps, rooms: visited.size, score: game.score};
}
