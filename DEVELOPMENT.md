# Soulbound development backlog

## Public release polish

- [x] Group title actions and improve keyboard focus and responsive spacing.
- [x] Improve HUD bars, damage labels, sword impacts and form transitions.
- [x] Preserve manual CSS and original sword assets; check 48 sprite orientations and scales.
- [x] Correct pointer mapping inside the canvas border and test reduced motion.
- [x] Verify Armory, Classic, Spirit War and mobile touch in Chrome; run Firefox and regression checks.
- [x] Capture five representative Canvas scenes and verify project-subdirectory hosting.
- [ ] Human playtest on physical mobile devices and review public deployment after approval.

## Spirit War 7.0

See [SPIRIT_WAR_ROADMAP.md](SPIRIT_WAR_ROADMAP.md) for the 85 acceptance milestones.
Human difficulty, physical-device usability and accessibility review remain open.


## Spiritual Armory 6.2

- [x] Recover the VS Code collection markup, styles and partial copy.
- [x] Integrate original red and white/gold sprites with cropped working copies.
- [x] Add form previews, comparisons, equip controls and playstyle guidance.
- [x] Add a skippable tutorial and in-game controls reference.
- [x] Test sprite orientation, browser input and mobile layout.
- [ ] Human playtest on a physical phone and evaluate contrast on different displays.

## Living Combat 6.0

- [x] Implement combat timing, weapon identities, enemy decisions and build modifiers. See [the 54 acceptance checks](LIVING_COMBAT_ROADMAP.md).
- [x] Add boss reactions, seeded laboratory and collision profiling.
- [x] Run 1,000 seeded encounters and 48 weapon–rival raids; document bot limitations.
- [x] Validate Chrome and Firefox input flows and save regressions.
- [ ] Human playtest combat feel, boss difficulty, accessibility and physical controllers.
- [ ] Verify Safari on an authorized WebDriver installation.

Measurements and release notes are in [CHANGELOG-LIVING-COMBAT.md](CHANGELOG-LIVING-COMBAT.md).

## Supervisor instructions

Work top to bottom. Each unchecked Markdown checkbox is one independently verifiable task. Acceptance criteria are on the same line as the checkbox so the supervisor passes them to Codex. Preserve existing modes, save compatibility and vanilla Canvas architecture. Add focused automated tests with each change and run the configured regression suite. Do not mark tasks complete until their criteria pass. The supervisor marks tasks in its isolated worktree after tests pass. Its configured limit is 24 launches per run, so completing this backlog may require multiple reviewed runs.

## Existing expansion coverage

These items are implemented and should be preserved. The unchecked work below extends or verifies them without rebuilding them.

- [x] Shattered Realms routes Adventure through five realms and Endless through a repeating realm cycle; Classic remains separate. Acceptance: routing tests cover boundaries and Classic storage.
- [x] Forgotten Forest includes leaf motifs and healing spores. Acceptance: realm tests cover its field activation and healing.
- [x] Ashen Citadel includes stone motifs and damaging embers. Acceptance: realm tests cover its field activation and damage.
- [x] Frozen Abyss includes ice motifs and slowing frost. Acceptance: realm tests cover its field activation and slow.
- [x] Crimson Rift includes rift motifs and displacement. Acceptance: realm tests cover its field activation and displacement.
- [x] Celestial Throne includes star motifs and spirit recovery. Acceptance: realm tests cover its field activation and energy.
- [x] Fourteen additional named enemy variants use shared shield, heal, flight, zone, summon, blink, sniper and elite roles. Acceptance: enemy tests exercise role behavior and variant creation.
- [x] Briar Sovereign, Cinder Regent, Abyss Leviathan, Rift Matriarch, Astral Judge and Celestial Exarch each have phased attacks and traits. Acceptance: boss tests cover phase transitions and finite movement.
- [x] Four blade stages, charged strikes, combos, dodge counters, elemental branches and ultimate attacks are available. Acceptance: combat and progression tests cover their effects.
- [x] Thirty-six blessings provide rarity, prerequisites and stack limits. Acceptance: blessing tests cover selection eligibility and caps.
- [x] Adventure and Endless have distinct routing and scores; profile records, feats and cosmetic colors persist locally. Acceptance: progression and storage tests pass.
- [x] Canvas effects, synthesized sound, volume settings and reduced motion exist. Acceptance: settings tests and browser smoke tests pass.
- [x] Fixed-step gameplay, seeded simulations and synchronous rendering profiling exist. Acceptance: gameplay tests pass at 30, 60 and 144 FPS and the profile command completes.

## Input and controller support

- [x] Add a controller input adapter using the browser Gamepad API. Acceptance: mocked connected pads produce normalized movement and aim vectors, with no input when no pad exists.
- [x] Add radial stick dead zones and response scaling. Acceptance: tests cover center drift, diagonal normalization, threshold continuity and full deflection.
- [x] Bind controller combat actions to dash, attack, blast, transform and ultimate. Acceptance: input tests verify each action, held attack and single-fire button edges.
- [x] Make menus and upgrade selection navigable with a controller. Acceptance: mocked directional and confirm/back inputs navigate title, settings, pause and upgrade screens without repeat storms.
- [x] Handle controller disconnect and reconnect during play. Acceptance: tests confirm held actions clear on disconnect and play pauses when the active controller disappears.
- [x] Display input hints for the active input method. Acceptance: UI tests confirm keyboard and controller prompts switch without changing saved settings.

## Combat and enemy depth

- [x] Add distinct blade-stage attack behavior beyond stat scaling. Acceptance: tests demonstrate a unique bounded effect for each evolved stage and unchanged Dormant behavior.
- [x] Add combo branching based on attack timing. Acceptance: tests distinguish early, late and expired input windows and prevent infinite chains.
- [x] Add buffered attack input with a bounded expiry. Acceptance: tests show a valid queued strike fires once after recovery and stale input is discarded on pause.
- [x] Add distinct enemy follow-up combinations for shield, sniper and zone roles. Acceptance: tests verify telegraphs precede each follow-up and interrupted sequences cannot fire.
- [x] Add a readable boss attack sequence preview during introductions. Acceptance: UI tests verify the current boss name and attack cues appear without blocking simulation beyond the intro.
- [x] Add combat accessibility cues for incoming off-screen threats. Acceptance: tests verify indicators track hostile attacks, clamp to viewport edges and respect reduced motion.

## Procedural encounters and replayability

- [x] Introduce a seedable encounter random source. Acceptance: identical seeds reproduce encounter choices and different seeds can differ without changing default play.
- [x] Build a budget-based encounter composer. Acceptance: tests verify budget limits, valid roles and bounded enemy counts across 100 seeds.
- [x] Add realm-specific encounter formations. Acceptance: tests verify legal spawn positions and at least two distinct formations per realm.
- [x] Add a pacing director that limits simultaneous threats. Acceptance: tests verify attack reservations release on defeat and never starve a living encounter.
- [x] Add optional encounter objectives with explicit risk and reward. Acceptance: tests cover acceptance, completion, failure and no reward duplication.
- [x] Add seeded blessing offers for reproducible runs. Acceptance: identical seeds and build state reproduce offers while prerequisites and stack caps remain valid.
- [x] Add an in-game run summary with damage sources and build history. Acceptance: tests cover victory, defeat and empty histories without changing score records.

## Progression and cosmetics

- [x] Add a persistent profile schema version and migration path. Acceptance: tests load legacy, malformed and future-version records without losing recognized valid progress.
- [x] Add a cosmetic selection screen with unlock requirements. Acceptance: tests prevent locked selection, persist unlocked choices and retain combat stats.
- [x] Add independently selectable sword trail cosmetics. Acceptance: tests cover unlocks and persistence and verify cosmetic choices leave hit detection unchanged.
- [x] Add a realm record view with best results by mode. Acceptance: tests keep Classic, Adventure and Endless records separate and handle missing storage.
- [x] Add an opt-in local achievement notification queue. Acceptance: tests show each new unlock once, preserve order and suppress notifications when disabled.

## Sound and presentation

- [x] Add audio voice limits and sound priority. Acceptance: mocked Web Audio tests cap concurrent voices and allow critical hurt cues under heavy combat.
- [x] Add separate music and effects mute controls with persistent settings. Acceptance: tests verify mute isolation, legacy settings migration and silent initialization.
- [x] Add distinct visual death sequences for enemy roles. Acceptance: tests verify finite lifetimes, bounded particle counts and reduced-motion fallback.
- [x] Add scalable telegraph contrast against every realm palette. Acceptance: rendering tests verify foreground outlines remain visible and danger cues do not rely on color alone.
- [x] Add keyboard-accessible DOM controls for menus and settings. Acceptance: browser tests verify focus order, visible focus, Escape behavior and accessible names.

## Browser quality and performance

- [x] Add a browser test runner that can target Chromium, Firefox and WebKit when available. Acceptance: document prerequisites and report unavailable engines explicitly without silently passing them.
- [x] Add cross-browser smoke cases for audio activation and storage denial. Acceptance: supported engines start a run without uncaught errors when storage is blocked or audio is unavailable.
- [x] Add responsive canvas and pointer mapping tests. Acceptance: browser tests cover narrow, wide and high-DPI viewports and verify aiming coordinates.
- [x] Add particle pooling with a hard capacity. Acceptance: stress tests verify bounded allocation, clean reuse and correct expiration.
- [x] Add repeatable frame-time and allocation benchmarks. Acceptance: benchmark reports workload, runtime and percentile timings without machine-specific pass thresholds.
- [x] Add visibility-change input cleanup and pause behavior. Acceptance: tests cover held keys, mouse charging and controller state when the page becomes hidden.
- [x] Add regression coverage for complete Endless realm cycles. Acceptance: seeded tests cross multiple cycles with finite state, valid spawns and increasing bounded difficulty.
- [x] Add long-run save and score corruption regression tests. Acceptance: tests cover invalid JSON, unavailable storage, nonfinite scores and duplicate unlock records.

## External validation

- [ ] Human playtesting for charged attack timing, readability and build balance. Acceptance: record observations from multiple builds and realms.
- [ ] Human screen-reader and keyboard-only menu accessibility review. Acceptance: record assistive technology results and actionable issues.
- [ ] GPU frame pacing and memory profiling on older hardware. Acceptance: record device, browser, workload and frame-time distribution.
- [ ] Review real audio levels on speakers and headphones. Acceptance: record listening conditions and any clipping or fatigue issues.

## Test interpretation

Browser smoke tests use synthetic input and fixed simulation steps. Seeded bots aim at the nearest enemy and choose upgrades by priority. Their win rates do not establish human difficulty. The simulator stops Endless after wave 20. Synchronous Canvas timings exclude GPU presentation. External validation remains pending until evidence is recorded.

## Automated validation evidence

The Firefox WebDriver test now exercises native Tab, Enter and Escape input, settings focus retention and accessible status text. A human screen-reader review is still required.

A headless Chrome sample on Apple M2 with Metal enabled ran 180 frames of Adventure wave 13 with 15 enemies and about 80 particles. The last sample reported 16.7 ms p50, 16.8 ms p95, 50 ms p99 and 66.6 ms maximum frame interval. This is a short sample on current hardware. Older-device GPU pacing and memory profiling remain open.

An offline Web Audio render of twelve simultaneous effects at full effects volume measured 0.2975 peak and 0.0163 RMS, with no sample clipping. It does not establish perceived loudness or listening fatigue on physical output devices.

Use `node tests/frame-profile.cjs --audio` to reproduce the local measurements.

# Soulbound 2.0 — Dungeon exploration

Work on `development/dungeon-expansion`. Keep Classic, Adventure and Endless compatible. Each item requires focused tests and regression checks before completion.

## Dungeon engine
- [x] Seeded room graph with eight room types and guaranteed connectivity. Acceptance: 500 seeds have reachable rooms and a reachable final chamber.
- [x] Tile walls, doors, collision and safe room transitions. Acceptance: movement cannot cross walls or locked doors and transitions arrive in clear space.
- [x] Dungeon mode integration and discovery minimap. Acceptance: the title starts a separate run and the map hides unexplored rooms.

## Room variety
- [x] Combat and elite rooms. Acceptance: doors unlock only after defeating the encounter.
- [x] Treasure and healing sanctuary rooms. Acceptance: rewards and healing can each be claimed once.
- [x] Trap and puzzle rooms. Acceptance: traps telegraph damage and puzzles unlock doors only on the correct sequence.
- [x] Merchant rooms. Acceptance: inventory and currency transactions are atomic.

## Equipment
- [x] Equipment catalog and loot tables. Acceptance: at least 25 wearable items plus six consumables across five rarities.
- [x] Inventory, equipment comparison and consumables. Acceptance: equip, unequip and use respect capacity and item effects.
- [x] Combat equipment effects and synergies. Acceptance: stat changes and set bonuses apply and reverse correctly.

## Skills
- [x] Three connected skill branches. Acceptance: at least 30 nodes have meaningful effects and valid prerequisites.
- [x] Skill purchases and interface. Acceptance: points cannot go negative and invalid purchases leave state unchanged.

## Sanctuary and quests
- [x] Sanctuary and five NPC dialogues. Acceptance: each NPC has distinct dialogue and interactions.
- [x] Fifteen quests and reward tracking. Acceptance: actual objectives complete once and rewards cannot be duplicated.
- [x] Merchant purchases and currency. Acceptance: insufficient funds and full inventory preserve state.

## Dungeon bosses
- [x] Four distinct phased bosses. Acceptance: each has multiple telegraphed attacks, weaknesses and environmental interaction.
- [x] Boss introductions, defeat sequences and rewards. Acceptance: transitions and rewards occur once.

## Presentation
- [x] Procedural lighting, textures, particles and camera. Acceptance: rooms remain readable with reduced motion and bounded rendering.
- [x] Responsive inventory and skill interfaces. Acceptance: keyboard and pointer can operate all actions.

## Saves
- [x] Versioned dungeon checkpoints and recovery. Acceptance: valid progress restores and corrupt storage falls back without changing existing mode records.

## Validation and balance
- [x] Comprehensive dungeon regression tests. Acceptance: cover connectivity, collision, transitions, items, skills, quests, bosses and migration.
- [x] Browser dungeon playthroughs. Acceptance: simulated input completes a run at multiple sizes and available engines.
- [x] Build simulations and loot distribution. Acceptance: seeded reports include difficulty and identify excessive combinations.
- [x] Stress and rendering profiles. Acceptance: large scenes report timings, fixes address measured bottlenecks and limitations are documented.

## Dungeon validation evidence

- The full regression runner passed 52 suites with Chrome enabled. Connectivity covers 500 seeds and 8,000 rooms. Focused suites cover collision, swept knockback, room interactions, equipment, all 30 skill effects, quests, purchases, four boss phase sets and save recovery.
- Input-driven dungeon victories passed in headless Chrome and Firefox at 1280 × 800 and 640 × 480 window sizes. The broader WebDriver matrix lacked ChromeDriver and Safari automation timed out on this host. Chrome was tested through the standalone runner.
- Twelve seeds per build produced 12/12 victories for blade, spirit and guard. Mean run times were 53.6, 55.0 and 55.7 seconds, with mean damage taken of 62.0, 64.2 and 53.9. All 36 runs reached all three boss phases. These are deterministic bot results.
- Across those runs, snipers dealt 748 damage and thorns dealt 567. Combat rooms accounted for 1,289 damage, elite rooms 582 and bosses 290. Counts depend on route and bot policy.
- Twenty thousand loot rolls per depth produced rarity counts of 11,023 / 5,505 / 2,451 / 815 / 206 at depth 1 and 9,040 / 5,527 / 3,402 / 1,633 / 398 at depth 15, from common through legendary.
- A maximum-stack finisher stress test found a peak of 819 before tuning and 679 after adding risk and fury bonuses together and making resonance additive. The unstacked peak was 146. This stress case assumes an unusually advanced build.
- An Apple M2 headless Chrome sample with 80 enemies and particles measured 0.6 ms synchronous draw p95 and 0.3 ms update p95. Frame intervals were 33.3 ms p50, 49.9 ms p95 and 50.0 ms p99 over 180 frames. Canvas submission timings exclude GPU presentation. Torch glows are cached and crowded enemy blur is reduced. Stress rendering still needs profiling on lower-end devices.
- Human difficulty, visual readability, audio and accessibility review remain outstanding. No human playtest was performed for this expansion.

Reproduce with `node tests/run-all.cjs --browsers`, `node tests/cross-browser.cjs firefox --require`, `node tests/dungeon-simulate.cjs 1 2 3 4 5 6 7 8 9 10 11 12` and `node tests/frame-profile.cjs --dungeon`.

# Soulbound 3.0 — Awakening system

Branch `development/awakening-system`. The original blade remains the default for existing players.

## Phase 1–3 — Framework, paths and forms
- [x] Add opt-in data-driven weapon paths, timed forms and legacy fallback. Acceptance: six paths load without changing starter behavior.
- [x] Implement path techniques and bounded resource costs. Acceptance: each path has a primary, charged technique and ultimate signature.
- [x] Add activation, cancellation, recovery and cooldown rules. Acceptance: tests cover all paths, costs and expiration.
- [x] Add directional parry and intentional late attack cancellation. Acceptance: front and rear hits differ and early cancellation is rejected.

## Phase 4 — Advanced combat
- [x] Verify guard breaks, displacement, stun resistance, combo limits and training feedback with focused tests.

## Phase 5 — Mastery
- [x] Verify persistent mastery, milestones, cosmetics and migration with focused tests.

## Phase 6 — Artwork
- [x] Add optional sprite loading, metadata, fallback and preview without supplying finished art. Acceptance: artwork tests cover pivots, sheet frames and high-DPI dimensions. See assets/weapons/README.md.

## Phase 7 — Trials
- [x] Implement and validate six distinct trials, records and one-time rewards. Acceptance: `tests/awakening-trials.cjs` exercises objectives, retries, timeouts and duplicate prevention.

## Phase 8 — Presentation
- [x] Complete HUD, accessible menus, trial results and reduced-motion feedback. Acceptance: path-specific trails, form indicators, cooldowns and trial navigation share the existing controls.

## Phase 9 — Balance
- [x] Run cross-mode, weapon, resource and trial regressions and seeded comparisons.
  Acceptance: all 18 path/form combinations, equipment, skills, saves, trial rewards and input flows pass.
- [x] Tune Frostbound passive after simulation exposed excessive blocking. Its free barrier now has a six-second cooldown.
- [x] Compare power and spirit bots at seeds 7 and 19. All 24 Classic runs won.
  Mean seconds / damage taken (power, spirit) were Eclipse 55/106, 56/136; Crimson 58/128, 58/139;
  Storm 58/126, 59/126; Frost 63/64, 62/61; Celestial 58/79, 58/98; Void 56/90, 56/53.
  Frost previously took 20 and 12 mean damage with a two-second passive cooldown. These small samples
  suggest remaining defensive and risk differences. They do not establish human difficulty.
  Capped actual damage dealt was 5,668 per completed run for every policy, so it is not a DPS comparison.

## Phase 10 — Release
- [x] Run browser and full regression checks, profile, document and push the branch.
  Acceptance: full Node regression runner and Chrome/Firefox checks pass, with test limitations recorded below.
- [x] Verify artwork fallback, training timing, six trial entry/retry flows and high-DPI backing resolution.
- [x] Document controls, numeric techniques and asset setup in README.md.

## Awakening verification and limits

The final regression run passed 59 suites including Chrome.

Chrome smoke tests cover Classic, Adventure and Dungeon victories and Endless
through its first boss at 1280 × 800 and 640 × 480, plus 2× display scaling.
All six trial menus, form activation, pause and retry were exercised in Chrome
and Firefox. Focused tests simulate trial objectives and rewards. Full
input-only trial victories in a browser and physical controller play remain
manual validation tasks. Firefox WebDriver also completed Dungeon runs at both
sizes. The ChromeDriver WebDriver executable was unavailable and Safari WebDriver
timed out on this host. Chrome was tested with the standalone runner.

The 80-enemy dungeon profile on an Apple M2 measured 0.7ms draw p95 and
0.2ms update p95 over 180 frames. Frame intervals were 50ms p50 and 66.6ms
p95. CPU submission timings exclude GPU presentation. Profile results vary
with hardware and browser scheduling. Human combat feel, audio listening
and artwork alignment still need review on the target devices.

Reproduce with `node tests/run-all.cjs --browsers`,
`node tests/cross-browser.cjs firefox --require`,
`node tests/awakening-simulate.cjs 7 19` and
`node tests/frame-profile.cjs --dungeon`.


# World Beyond development

- [x] Separate world campaign, map, chapters and local progress with backup.
- [x] Eight regional definitions, eight adaptive three-phase rivals and seeded tournament brackets.
- [x] Optional ordered seals, telegraphed hazards, practice and journal.
- [x] Focused world tests and Chrome menu, pause and retry smoke checks.
- [x] Weapon loadout tradeoffs, branching form timing and checkpoint preservation.
- [x] Directional blocking and rival clashes; existing dodge and air-step mechanics remain available.
- [x] Tick-indexed replay for Classic, Adventure, Endless and World Beyond, with isolated playback and analytics.
- [ ] Advanced presentation and multi-floor expansion.
- [ ] Full cross-browser and release validation. See ASCENSION_ROADMAP.md for individual criteria.

## Ascension and World Beyond

Detailed acceptance criteria and milestone status are in [ASCENSION_ROADMAP.md](ASCENSION_ROADMAP.md).

- [x] Eight-region map, twelve chapters, discovery, safe arrivals, seals and searchable journal.
- [x] Eight adaptive rivals, tournament brackets, practice and separate raid signatures.
- [x] Formation slots, destructible conduits, path-specific form branches and loadout tradeoffs.
- [x] Three-floor expeditions, two generators, key gates, secrets and shareable codes.
- [x] Stable affix IDs, forge transactions, inventory filters and checkpoint-safe purchases.
- [x] Daily, restricted and eight-boss challenges, records and unlockable appearances.
- [x] Replay and analytics for supported arena modes, regional ambience and reduced-motion weather.
- [x] Native menus, standard gamepad navigation and touch controls.
- [x] Capture actual Canvas screenshots and test touch input in Chrome emulation.
- [ ] Human combat, sound and accessibility review on physical devices.
- [ ] Safari verification on a host with functioning Safari remote automation.

### Verification and balance

The extended generation run checked 2,000 seeds, alternating tree and loop
algorithms and cycling all three floors. It checked reciprocal doors, connected
tile floors and key reachability before locked rooms. The raid policy ran six
weapon paths against eight bosses at seeds 7 and 19. All 96 won, taking
10–22 simulated seconds with 0–28 health lost. This is a strong automated
policy, not a measure of human difficulty. Initial raids at lower health
ended too quickly, so raid health was increased. The rival practice policy
also won all 48 path–rival combinations after non-campaign health was
increased for the level-eight starting loadout. Those runs took 7–15 simulated
seconds and lost 0–12 health. The bot can still evade most attacks, so human
challenge tuning remains important.

A headless Chrome dungeon profile on Apple M2, with 80 enemies and 28 particles,
reported 1.5ms draw p95 and 0.4ms update p95 over 180 animation frames.
Frame intervals were 50ms p50 and 66.7ms p95. CPU submission excludes GPU
presentation. A formation-target microbenchmark reported 2,071ms allocating
versus 1,357ms reusing an output object across one million queries, with
matching checksums. This is a local microbenchmark, not a measured frame-rate
gain. Hardware and scheduling affect both measurements.

Chrome smoke covers 1280×800, 640×480 and 2× scaling, including an input-driven
eight-boss rush. Firefox WebDriver covers existing flows. Chrome mobile
emulation verifies touch movement press and release at 390×844. Physical
controller feel, audio listening, screen-reader experience and Safari remain
manual checks. Browser tests drive fixed-step updates using input events and
do not replace human playtesting. Replay excludes dungeon and trial modes.
