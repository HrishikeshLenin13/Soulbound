// Cached room art stays in world coordinates. The camera only changes presentation.
const DUNGEON_PALETTES = {
  combat: ["#837c69", "#575a4e", "#a78bfa"], elite: ["#867467", "#564a43", "#f472b6"],
  treasure: ["#998766", "#655746", "#fbbf24"], sanctuary: ["#79816a", "#515c4d", "#6ee7b7"],
  trap: ["#887466", "#65504a", "#fb7185"], merchant: ["#7f8880", "#4e5a58", "#67e8f9"],
  puzzle: ["#838578", "#545a54", "#c4b5fd"], boss: ["#857963", "#544d43", "#fde68a"],
};

function paintDungeonRoom(context, room) {
  const [floor, wall, accent] = DUNGEON_PALETTES[room.type];
  for (let y = 0; y < DUNGEON_ROWS; y++) for (let x = 0; x < DUNGEON_COLS; x++) {
    const px = x * DUNGEON_TILE, py = y * DUNGEON_TILE;
    const hash = Math.abs((x * 73856093) ^ (y * 19349663) ^ (room.id * 83492791));
    if (room.tiles[y][x] === "#") {
      context.fillStyle = wall; context.fillRect(px, py, 30, 30);
      context.strokeStyle = "#3f443a"; context.strokeRect(px + 1, py + 1, 28, 28);
      context.fillStyle = "rgba(255,255,255,.07)"; context.fillRect(px + 3, py + 3, 24, 2);
      context.fillStyle = "rgba(0,0,0,.24)"; context.fillRect(px + 3, py + 24, 24, 4);
    } else {
      context.fillStyle = floor; context.fillRect(px, py, 30, 30);
      context.fillStyle = hash % 3 ? "rgba(41,45,50,.06)" : "rgba(244,241,232,.06)";
      context.fillRect(px, py, 30, 30);
      if (hash % 7 === 0) {
        context.strokeStyle = "rgba(255,255,255,.07)";
        context.beginPath(); context.moveTo(px + 5, py + 8);
        context.lineTo(px + 13, py + 13); context.lineTo(px + 11, py + 20); context.stroke();
      }
      if (hash % 19 === 0) {
        context.fillStyle = accent; context.globalAlpha = .2;
        context.fillRect(px + 13, py + 13, 4, 4); context.globalAlpha = 1;
      }
    }
  }
  for (const dir of DUNGEON_DIRECTIONS) {
    if (room.doors[dir.name] === undefined) continue;
    for (let y = 0; y < DUNGEON_ROWS; y++) for (let x = 0; x < DUNGEON_COLS; x++) {
      if (!isDoorTile(dir.name, x, y)) continue;
      context.fillStyle = room.locked ? "#733448" : "#27545d";
      context.fillRect(x * 30 + 2, y * 30 + 2, 26, 26);
      context.strokeStyle = room.locked ? "#fb7185" : "#67e8f9";
      context.strokeRect(x * 30 + 5, y * 30 + 5, 20, 20);
    }
  }
}

function updateDungeonCamera(dt, snap = false) {
  const camera = game.dungeon?.camera;
  if (!camera) return;
  const zoom = settings.reducedMotion ? 1 : 1.05;
  const maxX = 960 - 960 / zoom, maxY = 540 - 540 / zoom;
  const x = Math.max(0, Math.min(maxX, game.player.x - 480 / zoom));
  const y = Math.max(0, Math.min(maxY, game.player.y - 270 / zoom));
  const blend = snap || settings.reducedMotion ? 1 : 1 - Math.exp(-6 * dt);
  camera.x += (x - camera.x) * blend; camera.y += (y - camera.y) * blend;
  camera.zoom = zoom; camera.time += dt;
}

function dungeonScreenToWorld(x, y) {
  const camera = game.dungeon?.camera;
  return camera ? {x: x / camera.zoom + camera.x, y: y / camera.zoom + camera.y} : {x, y};
}

let dungeonTorchGlow = null;
function getDungeonTorchGlow() {
  if (dungeonTorchGlow) return dungeonTorchGlow;
  dungeonTorchGlow = document.createElement("canvas");
  dungeonTorchGlow.width = 120; dungeonTorchGlow.height = 120;
  const light = dungeonTorchGlow.getContext("2d");
  const glow = light.createRadialGradient(60, 60, 2, 60, 60, 58);
  glow.addColorStop(0, "rgba(255,170,80,.36)"); glow.addColorStop(1, "rgba(255,140,60,0)");
  light.fillStyle = glow; light.fillRect(0, 0, 120, 120);
  return dungeonTorchGlow;
}

function drawDungeonLighting(context, room) {
  const camera = game.dungeon.camera, p = game.player;
  context.save();
  const shade = context.createRadialGradient(p.x, p.y, 60, p.x, p.y, 440);
  shade.addColorStop(0, "rgba(5,4,14,0)");
  shade.addColorStop(1, "rgba(5,4,14,.56)");
  context.fillStyle = shade; context.fillRect(0, 0, 960, 540);
  for (const [x, y] of [[65, 65], [895, 65], [65, 475], [895, 475]]) {
    const flicker = settings.reducedMotion ? 1 : .92 + Math.sin(camera.time * 7 + x) * .08;
    const size = 120 * flicker;
    context.drawImage(getDungeonTorchGlow(), x - size / 2, y - size / 2, size, size);
    context.fillStyle = "#fdba74"; context.beginPath();
    context.moveTo(x, y - 9 * flicker); context.lineTo(x + 5, y + 3);
    context.lineTo(x - 5, y + 3); context.closePath(); context.fill();
    context.fillStyle = "#624434"; context.fillRect(x - 6, y + 4, 12, 3);
  }
  context.restore();
}

function drawDungeonShadow(context, actor) {
  context.save(); context.fillStyle = "rgba(0,0,0,.4)";
  context.beginPath(); context.ellipse(actor.x, actor.y + actor.radius * .7, actor.radius * 1.1, actor.radius * .38, 0, 0, Math.PI * 2);
  context.fill(); context.restore();
}
