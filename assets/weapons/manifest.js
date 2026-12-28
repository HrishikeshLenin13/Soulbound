// Enable individual files after adding your transparent PNG artwork.
// Coordinates are normalized pivots in the image. Angle is in radians.
const WEAPON_ART = Object.fromEntries([
  "eclipse-fang", "crimson-sovereign", "stormbreaker",
  "frostbound-oath", "celestial-verdict", "void-requiem"
].map(id => [id, {
  sealed: null, awakened: null, ultimate: null, slash: null
}]));
// Example after adding a file:
// WEAPON_ART["eclipse-fang"].sealed = {
//   src: "./assets/weapons/eclipse-fang/sealed.png",
//   pivotX: 0.12, pivotY: 0.5, length: 44, angle: 0
// };

// User-drawn vertical sprites point upward. Rotate clockwise to face local +X.
// One drawing is reused where a separate form sprite was not supplied.
for (const id of ["crimson-sovereign", "celestial-verdict"]) {
  const base = "./assets/weapons/" + id + "/";
  const red = id === "crimson-sovereign";
  for (const [form, length] of [["sealed", 44], ["awakened", 64], ["ultimate", 82]]) {
    const file = red && form === "sealed" ? "sealed.png" : "blade.png";
    WEAPON_ART[id][form] = {
      src: base + file, vertical: true, angle: Math.PI / 2,
      pivotX: red ? .5 : .51, pivotY: red ? .89 : .93, length
    };
  }
}
