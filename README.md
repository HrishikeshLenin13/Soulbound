# Soulbound — The Shattered Realms

A lightweight Canvas action roguelike. Fight with a spiritual sword, collect blessings and evolve your blade across five realms or explore a seeded dungeon. The game uses vanilla HTML, CSS and JavaScript with synthesized Web Audio effects.

## Start

Open `index.html` in a desktop browser or use VS Code Live Server. GitHub Pages can serve the repository root directly. There is no build step or dependency installation.

On the title screen, select **1 Classic**, **2 Adventure**, **3 Endless**, or **4 Dungeon**, then press Enter or click the arena. **5** resumes a saved dungeon checkpoint when available. **C** toggles challenge difficulty. **V** opens the appearance and trail selector. **H** opens realm records.

- Classic keeps the original seven encounters and Soul Warden.
- Adventure spans fifteen encounters across the Forgotten Forest, Ashen Citadel, Frozen Abyss, Crimson Rift and Celestial Throne. Six new bosses appear along the route.
- Endless cycles realms and bosses as waves grow harder. Its score is recorded separately.
- Dungeon connects 16 seeded chambers with combat, elite, treasure, sanctuary, trap, merchant, puzzle and boss rooms. The final chamber contains one of four phased bosses.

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
| F | Start an optional timed elite hunt in arena modes, or interact in a dungeon |
| I | Open dungeon inventory |
| Y | Open the dungeon skill tree |
| 1 / 2 / 3 | Choose a blessing |
| P / Escape | Pause or resume |
| T | Return to title from pause or results |
| O | Settings from title or pause |

In settings, use left/right for effects volume, brackets for ambience volume, S for screen shake, M for reduced motion, N for achievement notifications, J for music mute and K for effects mute. Settings and progress are stored locally when browser storage is available.

Standard-layout controllers use the left stick to move and right stick to aim. A attacks, B dashes, X blasts, Y transforms, RB uses the ultimate and Start pauses. Use the D-pad and A/B to navigate menus. LB opens records on the title screen. Native menu buttons also support Tab and Enter.

At the end of a run, press U for damage sources and blessing history.

## Dungeon expeditions

Start in the sanctuary. Approach a resident and press **F**, then **Enter** to open their service. The tutor opens skills, the merchant sells equipment and supplies, the archivist offers quests, the healer restores resources, and the cartographer shows the explored map. A merchant chamber also has a counter to interact with.

Use **I** for the bag and equipped items. Navigate with arrows, **Enter** to equip or consume, and **U** to unequip. Use **Y** for the three connected skill branches and spend points earned on level-up. Activate puzzle seals in the order shown in the HUD. Break boss seals with **F** to expose the boss briefly.

Quests are accepted and claimed at the archivist. An accepted final-boss quest is settled at victory. Remaining gold converts to score at five points per gold. Dungeon checkpoints are saved in safe rooms and after eligible actions. **5 Continue** restores the latest valid checkpoint, with a previous copy available for recovery. Starting a new dungeon replaces the active checkpoint. Browser storage must be available for saves.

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

The browser check uses Chrome at two viewport sizes. Set `CHROME_BIN` to the executable path if Chrome is installed elsewhere. It drives complete Classic, Adventure and Dungeon runs through browser input handlers and checks Endless startup.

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

### Dungeon validation and balance

```sh
node tests/dungeon-engine.cjs
node tests/dungeon-simulate.cjs 1 2 3 4 5 6 7 8 9 10 11 12
node tests/frame-profile.cjs --dungeon
```

The simulator compares blade, spirit and guard policies using the actual game update loop. It reports room time, damage sources, boss phases, loot distributions and a maximum-stack finisher stress test. Its navigation and upgrade choices are automated and do not represent human play. The frame profile stresses an 80-enemy dungeon scene and reports synchronous CPU timings and animation-frame intervals separately.

## Soulbound 3.0 · Awakening

The original blade remains the default. On the title screen use **W** to equip
one of six spiritual swords, **M** for mastery, **L** for trials, **Z** for
training and **X** for artwork preview. The native menu buttons offer the same
actions. Your selection and mastery are saved locally.

In a run, click to swing and hold the right mouse button for about 0.7 seconds
before releasing a charged strike. **G** opens a 0.18-second directional parry
window, **Shift** steps toward the cursor with an attack, **Space** dashes,
**Q** fires a spirit blast, **E** awakens and **R** activates the ultimate.
Use E again to cancel a form. **P** or **Escape** pauses. Controller bindings
are shown on the title screen and use the existing gamepad mapping. Training
displays hit and damage totals; H resets the dummy. Training and trials do not
award normal run loot or XP.

Awakening requires level 3 and 24 spirit for 12 seconds. Ultimate requires an
active awakening, level 6 and 60 spirit for 7 seconds. Ending a form starts
18 seconds of cooldown and 0.8 seconds of recovery. Charged techniques share
a 1.2-second cooldown and cost the spirit listed below. Air-step costs 18 spirit
and has a 3.5-second cooldown. Forms, counters and costs are simulated at a
fixed 120 Hz. Checkpoints preserve paid form time and cooldowns, and discard
temporary fields, walls and projectiles.

### Sword paths

Statistics below are damage / swing duration / reach multipliers relative to
the current blade. Ultimate swings also deal 12% more base damage. Each
ultimate triggers its signature once on a landed finisher. Form techniques
and passives have additional limits described below.

| Path | Statistics | Passive, primary and charged technique | Ultimate signature |
| --- | --- | --- | --- |
| Eclipse Fang | 0.92 / 0.88 / 1.12 | +8% critical chance, criticals restore 2 spirit per 2s. Finishers step 28px toward the target; charged hits step 36px. | Dominion places a 95px shadow field with four pulses. |
| Crimson Sovereign | 1.12 / 1.18 / 0.96 | Counters heal 2 per 2s. Reversal heals 5 on a counter; charged counters heal 8. | Cataclysm queues three expanding sweeps. |
| Stormbreaker | 0.92 / 0.96 / 1.04 | Dash and step hits restore 2 spirit per 2s. Lightning chains for 12 damage within 100px; charged hits move 48px forward. | Tempest places a 110px field with four marked strikes. |
| Frostbound Oath | 0.95 / 1.12 / 1.02 | Finishers against slowed enemies grant a 1.5s barrier every 6s. Hits slow by 25% for 1.2s; charged hits create a 2s barrier and wall. | Stillness slows nearby enemies and grants a temporary barrier. |
| Celestial Verdict | 0.88 / 1.00 / 1.22 | Quick hits restore 2 spirit per 2s. Quick primaries fire a radiant slash; charged hits add a short area strike. | Judgment marks three delayed strikes. |
| Void Requiem | 1.04 / 1.08 / 1.18 | Below half health, damage rises 15% and hits restore 1 spirit per 2s. Finishers strike nearby foes; charged hits pull enemies within 90px. | Horizon pulls foes and queues a bounded finishing burst. |

Charged costs in table order are 12, 14, 16, 16, 12 and 20 spirit. Parry
requires facing the attack, and a counter must aim toward its source. Attack
cancellation is allowed only after 65% of a swing. Bosses resist secondary
damage and slows. Repeated stuns grant temporary stun immunity.

### Mastery and trials

Each path has ten persistent milestones. The fifth unlocks a rate-limited
technique, and milestones two and seven unlock cosmetic colors. Open the
mastery screen for the counters and use C to cycle unlocked colors. Mastery
comes from confirmed hits and defensive events during play. Training and
trial combat do not farm regular mastery.

Trials offer three difficulties with 75, 60 and 45-second limits. Complete
the displayed objective, then defeat the central sentinel. Eclipse tests
step strikes and finishers, Crimson tests parries and counters, Storm tests
ordered beacons, Frost tests barriers and survival, Celestial tests ranged
hits, and Void tests pulls and low-health strikes. Scores are stored separately
by path and difficulty. The first victory awards the final mastery milestone
once. R retries a result and T returns to the title.

### Artwork and verification

Add original PNGs using the instructions in [assets/weapons/README.md](assets/weapons/README.md).
The game supplies procedural Canvas art when a sprite is disabled or missing.
No finished sword artwork is included.

```sh
node tests/run-all.cjs --browsers
node tests/cross-browser.cjs firefox --require
node tests/awakening-simulate.cjs 7 19
node tests/frame-profile.cjs --dungeon
```

The regression runner uses Node's built-in modules. Browser checks require
locally installed browsers and, for the WebDriver matrix, their drivers.
The Chrome smoke test covers full Classic, Adventure and Dungeon runs and
Endless through its first boss. It also exercises all six trial menus,
transformations and retry at two viewport sizes and a 2× display scale.
The seeded simulator uses automated policies and is not a human playtest.

### Technique limits

A landed technique can trigger at most once per swing. Primary technique
cooldowns are 0.6s where applicable, and awakened finishers can trigger their
extra form technique every 1.5s. Secondary attacks do not trigger more
techniques. The following values describe the configured effects.

- Eclipse charged hits move 36px. Dominion pulses four times at 0.5s intervals
  after a 0.3s warning, for 55% of blade damage per pulse within 95px.
- Crimson charged counters restore 8 vitality. Cataclysm queues three sweeps
  after 0.2/0.4/0.6s, each dealing 65% damage within 57/69/81px.
- Storm charged hits move 48px. Tempest marks four 38px strikes within a
  110px field, at 0.5s intervals after the first 0.3s warning.
- Frost charged hits create a 2s barrier and a wall with three projectile
  blocks. Stillness slows enemies within 140px for 2s, or 1s for bosses.
- Celestial radiant slashes travel at 420px/s for 0.55s. Charged area strikes
  deal 50% damage within 35px to at most two targets. Judgment queues three
  32px strikes for 80% damage at 0.24s intervals.
- Void charged hits pull nearby non-boss enemies 35% of the distance toward
  the impact within 90px. Horizon adds an 85px, 150% damage burst after 0.75s.
  Bosses do not move with pulls.

The focused tests in `tests/awakening-combat.cjs`,
`tests/awakening-advanced.cjs`, `tests/awakening-fields.cjs`,
`tests/awakening-integration.cjs`, `tests/awakening-mastery.cjs` and
`tests/awakening-trials.cjs` cover forms, timing, collisions, rewards,
equipment, skills, migration and bounded fields.

### Performance overlay

Press **F2** to show or hide FPS, session minimum and maximum, average frame
interval and the last 60 half-second samples. Green indicates at least 55 FPS,
yellow at least 30 FPS and red below 30 FPS. Hidden-tab time is excluded.
Run `node tests/performance-monitor.cjs` to check sampling and toggling.
