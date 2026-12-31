# Soulbound — The Spirit War 7.0

A lightweight Canvas action roguelike. Fight with a spiritual sword, collect blessings and evolve your blade across five realms or explore a seeded dungeon. The game uses vanilla HTML, CSS and JavaScript with synthesized Web Audio effects.

## AI use and artwork credits

I used OpenAI Codex to help write and revise Soulbound’s JavaScript, HTML,
and CSS. That included gameplay systems such as Spirit War, menus and
accessibility, and the visual redesign. Codex also helped write tests and
documentation, debug the game, and prepare releases.

Codex helped create the title screen’s [procedural SVG shrine landscape](assets/presentation/yondershrine.svg)
and the Canvas code that draws terrain, characters, and other in-game visuals.
I drew the original **Crimson Sovereign** and **Celestial Verdict** swords in
Piskel. Codex helped crop and integrate those drawings into the game. The
[weapon artwork guide](assets/weapons/README.md) links to the original files.

## The Shattered Realms visual edition

The fullscreen title opens over an original illustrated shrine landscape. Choose
**New Game** for Classic, **Game Modes** for the complete list of journeys and
tools, or **Continue** to resume a saved dungeon or expedition. **Tutorial**
teaches combat and **Spiritual Armory** opens previews and comparisons.

The arenas use procedural textures, terrain palettes and readable silhouettes
drawn in Canvas. The two original player-drawn sword assets still use their
existing form artwork and grip pivots.

[Desktop title](docs/screenshots/redesign-title-desktop.png) ·
[Mobile title](docs/screenshots/redesign-title-mobile.png) ·
[Classic](docs/screenshots/redesign-classic.png) ·
[Mobile combat](docs/screenshots/redesign-classic-mobile.png) ·
[Spirit War command board](docs/screenshots/redesign-war-board.png) ·
[Mobile Armory](docs/screenshots/redesign-armory-mobile.png) ·
[Dungeon](docs/screenshots/redesign-dungeon.png)

Use `node tests/capture-release.cjs --redesign` to reproduce the screenshots in
Chrome. Its combat screenshots use controlled scenes and an isolated profile.

## Release polish

The title menu groups arena modes, challenges, world operations and training
tools. Combat uses clearer stacked damage labels, directional impact marks and
short form transitions. Reduced motion suppresses decorative particles and
button motion while retaining combat warnings. The original sword artwork and
procedural fallbacks remain available.

Five representative Canvas captures are available below. These were staged
in an isolated browser using real game scenes and combat functions for
repeatable framing.

[Classic](docs/screenshots/release-classic.png) ·
[Crimson Sovereign](docs/screenshots/release-crimson.png) ·
[Celestial Verdict raid](docs/screenshots/release-celestial-raid.png) ·
[Spirit War](docs/screenshots/release-spirit-war.png) ·
[Dungeon](docs/screenshots/release-dungeon.png)

### Static hosting and release checks

Serve the repository root with Live Server or publish it as a GitHub Pages
branch root after review. No build step or server-side code is required.
Paths to scripts, styles and artwork are relative, so the game also works
under a project URL such as `/Soulbound/`. The release capture test serves
that subdirectory locally to verify loading without deploying.

```sh
node tests/run-all.cjs --browsers
node tests/capture-release.cjs
node tests/cross-browser.cjs firefox --require
```

The capture command requires Chrome and rewrites the five release screenshots.
Firefox automation requires geckodriver. Browser checks emulate mobile input
and layouts; physical-device and human feel testing remain useful before a
public launch.

## The Spirit War

Choose **Spirit War** on the title screen or press **;**. The command board
lets you select a faction, operation and companion. Deploy with Enter or choose
Battlefield for multi-point captures. Capture a point with **F** nearby and
stand clear of enemies until it is secured. Defeat the commander to finish.

- **O** opens War operations. Browse the atlas, diplomacy, journal, forge,
  mastery, endgame, service record and save tools there.
- **V** deploys to a battlefield. During battle **N** cycles squad orders and
  **Y** cycles companion commands. Touch controls expose the same actions.
- In War mastery, select a sword with **E**. Land three finishers with that
  path to unlock an art, then select a branch. Three charged hits unlock its
  ultimate timing tradeoff for war operations.
- Spend faction marks and fragments in the forge. Two presets store references
  to owned gear. War saves can be exported and imported from the operations menu.
- The command board can also be navigated with native buttons. On a standard
  controller, press both triggers on the title screen to enter Spirit War.
  Use the D-pad to select menu buttons and the south button to activate them.
  In combat, the left shoulder interacts, and D-pad up/down cycles companion
  and squad orders.

War progress uses its own versioned local-storage key and backup. Existing
world, dungeon, profile and artwork files remain in place. Simulation advances
on completed operations, never while idle. Replays are disabled for war runs
because their persistent state is not part of the existing replay format.

Architecture lives in `js/spirit-*.js`. Factions and persistence are in
`spirit-factions.js`, encounters and tactical units in `spirit-encounters.js`
and `spirit-battlefield.js`, and the remaining modules cover story, equipment,
mastery, endgame, profile and menus. See [the roadmap](SPIRIT_WAR_ROADMAP.md)
and [the release notes](CHANGELOG-SPIRIT-WAR.md).

Screenshots: [Command board](docs/screenshots/spirit-war-board.png) ·
[Atlas](docs/screenshots/spirit-war-atlas.png) ·
[Battlefield](docs/screenshots/spirit-war-battlefield.png) ·
[Forge](docs/screenshots/spirit-war-forge.png) ·
[Mobile](docs/screenshots/spirit-war-mobile.png).

### Spirit War verification

```sh
node tests/run-all.cjs --browsers
node tests/spirit-seeds.cjs 2000
node tests/spirit-benchmark.cjs
node tests/capture-spirit-war.cjs
node tests/cross-browser.cjs firefox --require
node tests/frame-profile.cjs --spirit
```

Browser capture and profiling require a local Chrome installation. Set
`CHROME_BIN` for a different executable. Firefox checks require geckodriver.
Safari WebDriver requires remote automation to be enabled in Safari settings.

## Spiritual Armory and first run

- Press **F4** or choose **Spiritual Armory** in the title menu. Browse the six
  swords, switch Sealed / Awakened / Ultimate, compare two weapons, and equip
  one. Statistics show base form values at levels 1, 3 and 6 without upgrades,
  critical hits or conditional effects. Ultimate damage assumes the standard
  branch. The original blade remains available through **W · Sword paths**.
- Press **F1** or select **Beginner tutorial** for guided movement, attacks,
  parries, dashes, blessings and transformations. **Escape** skips the tutorial.
  During play, **F1** or **?** opens the controls reference. Touch users can
  use the on-screen Parry and Help buttons.
- Crimson Sovereign uses the supplied red sprites. Celestial Verdict uses the
  supplied white/gold sprite. Source files and pivot settings are documented
  in [the artwork guide](assets/weapons/README.md).

Screenshots: [Armory](docs/screenshots/armory-6.2.png) ·
[Mobile Armory](docs/screenshots/armory-mobile-6.2.png) ·
[Tutorial](docs/screenshots/tutorial-6.2.png) ·
[Crimson combat](docs/screenshots/crimson-combat-6.2.png).

## Living Combat

Combat now tracks startup, active and recovery phases, with swept sword hits,
directional defense, poise and bounded secondary damage. Six sword paths have
different chains, finishers and form movement. Enemies respond to visible
attacks and use short defensive and retreat windows. Bosses expose affinity,
interrupt and resonance opportunities.

Press **0** at the title to open the seeded combat laboratory. Choose the enemy,
count, difficulty and seed with the arrow keys, then press Enter. In the lab,
**J** shows hitboxes, **K** shows decisions, **L** shows timing, **H** resets,
**1–6** switches paths and **[ / ]** applies eligible upgrades for comparison.
Boss counts are capped at four. Lab runs do not award normal progression.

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
| G | Directional parry |
| Shift | Spiritual step |
| Q | Spirit blast |
| E | Evolve the blade when eligible |
| B | Cycle fire, frost, storm and original blade branches from level 3 |
| R | Ultimate |
| F | Start an optional timed elite hunt in arena modes, or interact in a dungeon |
| I | Open dungeon inventory |
| Y | Open the dungeon skill tree |
| 1 / 2 / 3 | Choose a blessing |
| F1 / ? | Controls reference during play |
| F4 | Spiritual Armory from title |
| F2 | Performance display |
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
Original Crimson and Celestial artwork is included in `assets/weapons/originals/`.

```sh
node tests/run-all.cjs --browsers
node tests/capture-armory.cjs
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

## Ascension 5.0 and The World Beyond

From the title screen, **J** opens the eight-region, twelve-chapter world map.
Select a region with arrows or click its marker, then press Enter for the
chapter briefing. **V** opens a safe arrival in a discovered region. **Y** opens
the journal, where **F** searches and **G** cycles All, Active and Completed.
Choose dialogue responses with arrows. NPC trust can provide spirit support
on later visits. **F** activates the ordered seals in a campaign arena.
Break cyan conduits with two sword hits to burst nearby enemies.

**I** opens weapon loadout settings from the title or map. Balanced, Long Edge
and Quick Edge trade reach for speed. Blast and transformation branches have
separate choices. Tempo repeats a path technique on a finisher and Force adds
a delayed burst while transformed.

**U** opens the seeded tournament, **K** opens unlocked rival practice, **8**
opens Spirit Raids and **9** opens Daily Rift, Boss Rush and Restricted Oath.
Raid pillars can be shattered with sword hits. Toggle **P** in raid setup for
practice with separate records. The optional volatile modifier
adds regional hazards. Challenge seeds use the UTC date. Challenge and raid
records and cosmetics are stored locally. **D** opens combat records and replay
controls. Replay supports Classic, Adventure, Endless and World Beyond and
plays in an isolated frame. Dungeon and trial replays are unsupported.

**6** starts a three-floor vault expedition and **7** resumes its separate
checkpoint. Pick the tree or loop layout, use **N** for a new seed or **C**
to paste a WB1 code. Solve the seal puzzle to reveal the optional treasure
room and unlock the boss. Each floor carries equipment and skills forward.
In the dungeon bag, **S** sorts, **F** filters and **C** opens the forge in a
sanctuary or merchant room. Use arrows to select an item and action, **A** to
choose an affix, and Enter to confirm. Tempering and upgrades cost gold.
Dismantling consumes the item.

Touch devices show movement and action buttons during play. Touch and drag
on the arena to aim and attack. Desktop keyboard, mouse and standard gamepad
controls remain available. Reduced motion suppresses decorative weather.

### Architecture and saves

World data and validation live in `js/world-data.js`, campaign state in
`js/world-mode.js`, rival and raid behavior in `js/world-rivals.js` and
`js/raids.js`, and challenge rules in `js/challenges.js`. Expedition generation,
forge transactions and touch input live in `js/expedition.js`, `js/forge.js`
and `js/touch-controls.js`. The fixed-step loop remains in `js/game.js`.

World progress and expedition checkpoints use separate localStorage keys
and recovery copies. Existing dungeon checkpoints and scores remain separate.
Forged item IDs are registered before checkpoint decoding. Private browsing
or disabled storage can prevent persistence.

### Reproduce validation

```sh
node tests/run-all.cjs --browsers
node tests/cross-browser.cjs firefox --require
node tests/expedition-seeds.cjs 2000
node tests/raid-simulate.cjs 7
node tests/raid-simulate.cjs 7 --rivals
node tests/frame-profile.cjs --dungeon
node tests/formation-benchmark.cjs
node tests/capture-demo.cjs
```

The extended seed test and simulations are intentionally separate from the
quick regression runner. Chrome is required for screenshots and touch
emulation. See [demo screenshots](docs/screenshots/) and
[DEVELOPMENT.md](DEVELOPMENT.md) for results and limits.


### Living Combat validation

```sh
node tests/run-all.cjs --browsers
node tests/cross-browser.cjs firefox --require
node --expose-gc tests/living-stress.cjs
node tests/living-simulate.cjs 1000
node tests/frame-profile.cjs --living=100
```

The simulation uses a scripted input policy, not human playtesting. The
stress test measures collision and update CPU separately from browser frame
pacing. See [Living Combat results](CHANGELOG-LIVING-COMBAT.md) for measurements,
limitations and controls. Safari WebDriver may require manual authorization.
