# Weapon artwork

Add your own transparent PNGs under `assets/weapons/<weapon-id>/sealed.png`,
`awakened.png` and `ultimate.png`. The six IDs are listed in `manifest.js`.
No finished artwork is supplied.

Enable each image in `manifest.js` by replacing its null entry with an object
like `{src:"./assets/weapons/eclipse-fang/sealed.png", pivotX:0.12,
pivotY:0.5, length:44, angle:0}`. The pivot is normalized from the top-left,
length is the rendered width in logical pixels, and angle is a rotation in
radians. Draw the blade pointing right for angle zero. Each form has its own
settings. Missing or disabled art uses the procedural Canvas blade.

An optional `slash` entry accepts `{src:"./assets/weapons/eclipse-fang/slash.png",
frames:6}`. Frames must be equal-width cells arranged horizontally, centered
on the player and oriented to the right. The sheet replaces the procedural
swing while loaded. Use square cells for correct aspect ratio.

Open Artwork preview from the title screen (X). Up/down selects a weapon,
left/right selects a form, and Escape returns. Live Server and GitHub Pages
both use relative paths. The canvas uses a capped 2× backing resolution while
keeping gameplay coordinates at 960 × 540.
