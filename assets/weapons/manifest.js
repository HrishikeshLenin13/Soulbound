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
