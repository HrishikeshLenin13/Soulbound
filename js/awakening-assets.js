// The simulation stays in logical pixels even on high-DPI displays.
const GAME_WIDTH = 960, GAME_HEIGHT = 540;
const weaponImageCache = new Map();
function weaponImage(spec) {
  if (!spec?.src || typeof Image === "undefined") return null;
  if (!weaponImageCache.has(spec.src)) {
    const image = new Image();
    const entry = {image, ready:false};
    weaponImageCache.set(spec.src, entry);
    image.onload = () => {
      entry.ready = true;
      if (typeof window.dispatchEvent === "function") window.dispatchEvent(new Event("weapon-art-ready"));
    };
    image.onerror = () => { entry.ready = false; };
    image.src = spec.src;
  }
  const entry = weaponImageCache.get(spec.src);
  return entry.ready ? entry.image : null;
}
function weaponArtSpec(id, form) {
  return typeof WEAPON_ART === "undefined" ? null :
    WEAPON_ART[id]?.[["sealed","awakened","ultimate"][form]] || null;
}
function drawWeaponArt(context, id, form) {
  const spec = weaponArtSpec(id, form), image = weaponImage(spec);
  if (!image || !image.naturalWidth) return false;
  const length = Math.max(1, Number(spec.length) || 44);
  const width = spec.vertical ? length * image.naturalWidth / image.naturalHeight : length;
  const height = spec.vertical ? length : length * image.naturalHeight / image.naturalWidth;
  const px = Number.isFinite(spec.pivotX) ? spec.pivotX : .12;
  const py = Number.isFinite(spec.pivotY) ? spec.pivotY : .5;
  context.save();
  context.rotate(Number(spec.angle) || 0);
  context.imageSmoothingEnabled = false;
  if(spec.vertical){
    context.shadowColor=AWAKENING_BY_ID[id]?.color||"#ffffff";
    context.shadowBlur=settings.reducedMotion?0:3;
  }
  context.drawImage(image, -px * width, -py * height, width, height);
  context.restore();
  return true;
}
// Optional horizontal, equal-width slash frames, drawn in the attack's local space.
function drawWeaponSlash(context, id, progress, radius) {
  const spec = typeof WEAPON_ART === "undefined" ? null : WEAPON_ART[id]?.slash;
  const image = weaponImage(spec), frames = Math.floor(spec?.frames || 0);
  if (!image || frames < 1 || !image.naturalWidth) return false;
  const width = image.naturalWidth / frames;
  const frame = Math.min(frames - 1, Math.max(0, Math.floor(progress * frames)));
  const size = radius * 2;
  context.drawImage(image, frame * width, 0, width, image.naturalHeight,
    -size / 2, -size / 2, size, size);
  return true;
}
function configureCanvasResolution(canvas, context, ratio) {
  const scale = Math.max(1, Math.min(2, Number(ratio) || 1));
  const width = Math.round(GAME_WIDTH * scale), height = Math.round(GAME_HEIGHT * scale);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width; canvas.height = height;
  }
  if (context.setTransform) context.setTransform(width / GAME_WIDTH, 0, 0, height / GAME_HEIGHT, 0, 0);
}
