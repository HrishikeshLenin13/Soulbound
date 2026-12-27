# Living Combat Engine · 6.0

Each milestone requires the acceptance check described below. Existing systems
remain available while the new systems are integrated.

## Combat timing
- [x] LC01 Attack phases — startup, active and recovery are explicit and tested at 60/120 Hz.
- [x] LC02 Buffer — a queued strike executes once within its expiry window.
- [x] LC03 Cancels — guard and dash cancel only during permitted frames.
- [x] LC04 Directional parry — front timing succeeds and rear timing fails.
- [x] LC05 Guard breaks — charged attacks break guard with bounded immunity.
- [x] LC06 Counter windows — a successful parry grants one directional counter.
- [x] LC07 Poise — heavy hits deplete poise and stagger only after depletion.
- [x] LC08 Knockback — directional displacement stops at arena and dungeon walls.
- [x] LC09 Damage budget — repeated secondary effects cannot recursively trigger.
- [x] LC10 Timing regressions — deterministic tests cover interruptions and long frames.

## Enemy intelligence
- [x] LC11 Utility scores — visible observations produce bounded action scores.
- [x] LC12 Action selection — deterministic ties and cooldowns prevent thrashing.
- [x] LC13 Memory — recent observed attacks decay and expire.
- [x] LC14 Fairness — unseen resources and future inputs do not affect decisions.
- [x] LC15 Flanks — nearby allies reserve distinct approach slots.
- [x] LC16 Retreat — low-health ranged units retreat without permanent stalling.
- [x] LC17 Defense — predictable repetition changes guard policy with a tell.
- [x] LC18 Counterplay — every adaptive response has a recovery window.
- [x] LC19 Simulation — thousands of seeded decisions remain within bounds.

## Weapon identities
- [x] LC20 Path profiles — six paths have distinct chain data and tradeoffs.
- [x] LC21 Eclipse — finisher rewards a short reposition.
- [x] LC22 Crimson — counter finishers restore bounded health.
- [x] LC23 Storm — finishers chain to a limited number of targets.
- [x] LC24 Frost — finishers control movement with bounded slow.
- [x] LC25 Celestial — finishers emit a directional projectile.
- [x] LC26 Void — finishers pull eligible nearby enemies.
- [x] LC27 Forms — activation and expiry apply and remove modifiers exactly once.
- [x] LC28 Mastery — earned techniques unlock and survive save restoration.
- [x] LC29 Artwork — existing PNG manifests and procedural fallbacks both render.

## Builds
- [x] LC30 Modifier resolver — additive and multiplicative groups have deterministic caps.
- [x] LC31 Equipment — gear and skill contributions compose without double application.
- [x] LC32 Archetypes — critical, defense, speed, spirit and elemental builds compare.
- [x] LC33 Synergies — prerequisites and stack caps reject invalid combinations.
- [x] LC34 Preview — upgrade deltas match applied stat changes.
- [x] LC35 Build summary — active sources and caps are visible.
- [x] LC36 Icons — optional local PNG icons fall back safely when absent.

## Bosses and lab
- [x] LC37 Personalities — boss profiles choose distinct telegraphed attacks.
- [x] LC38 Reactive phases — threshold transitions happen once per phase.
- [x] LC39 Interrupts — eligible windups can be interrupted with punish windows.
- [x] LC40 Arenas — boss interactions respect geometry and cooldowns.
- [x] LC41 Weaknesses — resistance and vulnerability are bounded and readable.
- [x] LC42 Practice — difficulty and boss selection work without polluting records.
- [x] LC43 Lab setup — configurable enemies, count and seed reproduce encounters.
- [x] LC44 Lab telemetry — DPS, resources, combos and frame timing are shown.
- [x] LC45 Lab overlays — hitboxes and observed decisions can be toggled independently.
- [x] LC46 Comparisons — weapon and upgrade selections reset measurements cleanly.

## Performance and release
- [x] LC47 Spatial index — queries match brute force at boundaries.
- [x] LC48 Collision budget — measured indexed and baseline workloads agree.
- [x] LC49 Stress profile — 50, 100 and 200 enemy CPU and heap results are recorded.
- [x] LC50 Browser pacing — Chrome frame intervals and CPU submission are reported separately.
- [x] LC51 Seeded validation — at least 1,000 encounters and path comparisons run.
- [x] LC52 Compatibility — old saves load and all existing modes pass regressions.
- [x] LC53 Browser coverage — Chrome and Firefox input flows pass; Safari availability is recorded.
- [x] LC54 Release — static files, controls, limitations and changelog are documented.

Combat evidence: tests/living-timing.cjs, attack-buffer.cjs, awakening-advanced.cjs, gameplay.cjs and expansion-combat.cjs. Directional parry and guard-break behavior reuse the existing defense system.

Enemy evidence: tests/living-mind.cjs runs 5,000 deterministic decisions and checks visible memory, retreat cooldown and bounded intents.

Weapon evidence: tests/living-paths.cjs, awakening-combat.cjs, awakening-mastery.cjs and awakening-assets.cjs. No artwork was generated or overwritten.

Build evidence: tests/living-builds.cjs, skill-effects.cjs and stack-balance.cjs. Add local icons in assets/upgrades/manifest.js.

Boss and lab evidence: tests/living-boss.cjs and tests/living-lab.cjs; existing realm and raid suites cover distinct patterns and phase transitions. Open the laboratory with 0 on the title screen.

Performance and release evidence: tests/living-spatial.cjs, living-stress.cjs, living-simulate.cjs, frame-profile.cjs, run-all.cjs and cross-browser.cjs. See CHANGELOG-LIVING-COMBAT.md for measurements and Safari limitations.
