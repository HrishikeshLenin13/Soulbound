# Soulbound

Soulbound is a browser-based 2D action survival RPG. You wield a dormant spiritual sword that evolves as you defeat enemies and absorb their energy. Survive increasingly difficult waves and face a final boss with distinct attack patterns.

The game is a playable Canvas 2D survival run: move, swing, dash, blast, transform the blade, clear waves, and face the Soul Warden. The project uses vanilla HTML, CSS, and JavaScript.

## Run locally

1. In VS Code, choose **File → Open Folder…** and select the `Soulbound` folder.
2. With the Live Server extension available, right-click `index.html` in the Explorer and choose **Open with Live Server**.
3. You should see the Soulbound title screen on a centered dark arena. Press Enter or click to start, then open the browser's developer console if anything fails to load.

For a future GitHub Pages deployment, publish the folder containing `index.html` as the site's root. The CSS and JavaScript links use relative paths so they also work on a project site hosted below a repository name.

## Planned mechanics

| Input | Planned action |
| --- | --- |
| WASD | Move around the arena |
| Mouse and left click | Aim and swing the sword |
| Space | Dash |
| Q | Spend spiritual energy on a ranged blast |
| E | Activate an eligible weapon transformation |

Enemies will follow the player and attack at close range. Defeated enemies will award experience and spiritual energy. Experience raises the player's level, and the sword progresses from **Dormant Blade** to **Awakened Blade** to **Ascended Blade**. Surviving harder waves leads to a final boss with its own attacks. The player can pause or restart the run, and a local high score will persist in the browser with `localStorage`.

The arena will use near-black tones, a subtle grid, geometric characters, and glowing swords. Purple and cyan will distinguish spiritual effects. The HUD will use simple health and energy bars, with particles and brief screen shake for combat feedback.

## Development checklist

1. **Draw the arena and player**
   - [x] Draw a subtle grid on the canvas.
   - [x] Give the player a position and draw a simple geometric shape.
   - [x] Use `requestAnimationFrame` to redraw the arena and player.
   - [x] Track WASD input and keep the moving player inside the arena.
2. **Add basic combat**
   - [x] Convert mouse coordinates to canvas coordinates and aim the sword.
   - [x] Draw a short sword swing on left click.
   - [x] Spawn a single enemy that follows the player and attacks in range.
   - [x] Detect sword hits, update health, and draw the health bar.
3. **Add energy, abilities, and progression**
   - [x] Award energy and experience on defeats, handle leveling, and display both values.
   - [x] Add a Spacebar dash with a cooldown.
   - [x] Make Q spend energy to fire a blast.
   - [x] Unlock the Awakened and Ascended blade stages and activate eligible transformations with E.
4. **Build the survival loop**
   - [x] Spawn increasingly difficult waves as the player clears the arena.
   - [x] Add pause and resume controls that freeze gameplay updates.
   - [x] Show the run result and let the player restart.
   - [x] Track the run's score and persist the best score with `localStorage`.
5. **Create the boss and polish combat**
   - [x] Design a final boss with multiple phases and distinct attack patterns.
   - [x] Telegraph boss attacks and connect boss defeat to the victory screen.
   - [x] Add sword glow, spiritual particles, and brief screen shake.
   - [x] Tune animation timing, enemy balance, and the full run from start to finish.
