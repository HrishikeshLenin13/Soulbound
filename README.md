# Soulbound — The Shattered Realms

A lightweight Canvas action roguelike. Fight with a spiritual sword, collect blessings and evolve your blade across five realms. The game uses vanilla HTML, CSS and JavaScript with synthesized Web Audio effects.

## Start

Open `index.html` in a desktop browser or use VS Code Live Server. GitHub Pages can serve the repository root directly. There is no build step or dependency installation.

On the title screen, select **1 Classic**, **2 Adventure**, or **3 Endless**, then press Enter or click the arena. **C** toggles challenge difficulty. **V** opens the appearance and trail selector. **H** opens realm records.

- Classic keeps the original seven encounters and Soul Warden.
- Adventure spans fifteen encounters across the Forgotten Forest, Ashen Citadel, Frozen Abyss, Crimson Rift and Celestial Throne. Six new bosses appear along the route.
- Endless cycles realms and bosses as waves grow harder. Its score is recorded separately.

Forest fields heal, citadel embers damage, abyss fields slow, rift fields displace, and celestial fields restore spirit. Watch the marked circles before they activate.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse / hold left | Aim and chain strikes |
| Hold right, then release | Charge a heavy slash |
| Space | Dash; a precisely timed dodge opens a counterattack |
| Q | Spirit blast |
| E | Evolve the blade when eligible |
| B | Cycle fire, frost, storm and original blade branches from level 3 |
| R | Ultimate |
| F | Start an optional timed elite hunt outside boss waves |
| 1 / 2 / 3 | Choose a blessing |
| P / Escape | Pause or resume |
| T | Return to title from pause or results |
| O | Settings from title or pause |

In settings, use left/right for effects volume, brackets for ambience volume, S for screen shake, M for reduced motion, N for achievement notifications, J for music mute and K for effects mute. Settings and progress are stored locally when browser storage is available.

Standard-layout controllers use the left stick to move and right stick to aim. A attacks, B dashes, X blasts, Y transforms, RB uses the ultimate and Start pauses. Use the D-pad and A/B to navigate menus. LB opens records on the title screen. Native menu buttons also support Tab and Enter.

At the end of a run, press U for damage sources and blessing history.

## Progression

Blades unlock at levels 3, 6 and 8. Blessings have common, rare and legendary tiers, stack limits and prerequisites. Elemental, defensive and risk-based choices apply only to the current run. Cosmetics unlock through realm and boss records and never change combat stats.

Classic scores and existing settings retain their original storage keys. Adventure, Endless and challenge scores use separate keys. Profile records track runs, victories, kills, completed realms, bosses and feats.

## Verification

With Node installed, run the regression suites from the repository root.

```sh
node tests/run-all.cjs
node tests/run-all.cjs --browsers
node tests/benchmark.cjs
```

The browser option requires Chrome. The benchmark reports local percentile timings, particle allocations and a coarse heap delta. It does not measure GPU presentation.

The browser check uses Chrome at two viewport sizes. Set `CHROME_BIN` to the executable path if Chrome is installed elsewhere. It drives complete Classic and Adventure runs through browser input handlers and checks Endless startup.

```sh
MODE=adventure BUILD=spirit node tests/simulate.cjs 1 2 3
MODE=endless CHALLENGE=1 node tests/simulate.cjs 1
node tests/profile.cjs
```

The simulator accepts `classic`, `adventure`, or `endless` for MODE and `power`, `spirit`, or `vitality` for BUILD. Endless simulations stop after wave 20. Results include per-wave duration, damage by source and boss outcomes. The bot is deterministic for a given seed and build and does not measure human skill.

See DEVELOPMENT.md for the milestone checklist, profiling limits and remaining manual checks.

### Browser matrix

Run `node tests/cross-browser.cjs` to check Chromium, Firefox and Safari WebKit using installed WebDriver executables. Set `CHROMEDRIVER`, `GECKODRIVER` or `SAFARIDRIVER` to override their paths. Safari requires Allow remote automation in Safari’s developer settings. Use `node tests/cross-browser.cjs firefox --require` to fail when a selected engine is unavailable. The default reports unavailable engines explicitly. Chrome’s existing full-run smoke test remains available through `node tests/browser-smoke.cjs` and accepts `CHROME_BIN`.

### Device profiling

Run `node tests/frame-profile.cjs` for a live Chrome animation-frame sample. Add `--headed` to display the test scene, or `--audio` to also render a worst-case mix of twelve synthesized effects offline. Set `CHROME_BIN` to the Chrome executable when needed. Frame timings vary with display refresh, browser scheduling and hardware. Offline audio measurements cannot replace listening on speakers and headphones.
