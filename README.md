# Soulbound

Soulbound is a browser-based sword combat survival RPG built with vanilla HTML, CSS, JavaScript and Canvas 2D. Survive seven encounters, collect experience and spirit, evolve your blade, and defeat the Soul Warden.

## Run locally

Open the Soulbound folder in VS Code. With Live Server available, right-click `index.html` and choose **Open with Live Server**. You can also open the file directly in a desktop browser. No build step or dependencies are required.

For GitHub Pages, the project can be served from the directory containing `index.html`. Asset paths are relative.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Mouse and left click | Aim and swing; hold to chain attacks |
| Space | Dash in the movement direction or toward the cursor |
| Q | Fire a spirit blast |
| E | Transform when the next blade is unlocked |
| R | Spend 80 spirit on an area ultimate |
| P or Escape | Pause or resume |
| O on title or pause screen | Settings; arrows adjust volume, S toggles shake |
| 1, 2 or 3 | Choose a level-up blessing |
| R after a run | Restart |

The third strike in a chain has increased damage and knockback. Defeated enemies award XP and spirit. Level-ups offer three random blessings. Blade transformations unlock at levels 3, 6 and 9, changing stats and blast spread.

## Encounters

Shades pursue, hunters close quickly, brutes absorb damage, duelists lunge, spitters fire from range, and orbiters strafe while firing spread shots. The Rift Duelist, Astral Oracle and Soul Warden appear on waves 3, 5 and 7. Bosses change behavior as their health falls.

High scores, volume and shake settings are stored in browser local storage when available. Sound is synthesized using Web Audio after user interaction.

## Verification

Check syntax with `node --check js/game.js` and repeat for other scripts. The browser smoke test exercises movement, dash, pause, settings, attacks, upgrades, boss phases, victory and restart using a real Chrome instance.

Run `node tests/browser-smoke.cjs` on macOS with Chrome installed. On other systems set `CHROME_BIN` to the Chrome executable path. The test uses Node built-ins and a temporary local server.

Automated checks simulate input and game state. Full manual playthroughs, accessibility review and extended performance and balance testing remain useful. See DEVELOPMENT.md for status.

## Quality checks

Run the dependency-free regression checks with

```sh
node tests/gameplay.cjs
node tests/settings.cjs
node tests/browser-smoke.cjs
node tests/simulate.cjs 1 2 3
```

The browser check requires Chrome. Set `CHROME_BIN` to its executable on non-macOS systems. It plays a complete seeded run at two viewport sizes and reports synchronous drawing time.

Press **C** on the title screen to toggle challenge mode. Challenge scores are stored separately. In settings, **M** toggles reduced motion.

See DEVELOPMENT.md for the audit, simulation results and remaining human testing.
