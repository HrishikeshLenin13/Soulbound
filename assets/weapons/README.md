# Weapon artwork

Add your own transparent PNGs under `assets/weapons/<weapon-id>/sealed.png`,
`awakened.png` and `ultimate.png`. The six IDs are listed in `manifest.js`.
Crimson Sovereign and Celestial Verdict have supplied artwork. Other paths retain procedural fallbacks.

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

## Soulbound 6.2 original artwork

The unchanged source files are in `originals/`. Piskel 4 is the white/gold
Celestial Verdict, and Piskel 1 and 5 are dark red variants of Crimson
Sovereign. The unnumbered Piskel is byte-identical to 1, and Piskel 3 is
byte-identical to 4. Piskel 1 is used for the sealed red blade, reduced by
16× nearest-neighbor and cropped. Piskel 5 is cropped for awakened and
ultimate red forms. Piskel 4 is cropped and reused for all white/gold forms.
The form assignment for the two red variants is inferred from the brighter
outline on 5. Source transparency and colors are preserved.

Vertical sprites use a normalized handle pivot and a clockwise quarter-turn
in the manifest. Length is the complete sprite length in logical pixels.
