# Development status

## Phase 1 — Audit and regression coverage

- [x] Audit input, update order, combat, enemies, progression, persistence and rendering.
- [x] Fix frame-dependent hit windows, projectile tunneling and telegraph aim tracking.
- [x] Prevent phase skipping and damage during enemy introductions.
- [x] Add seeded Node regression tests and Chrome full-run input tests.
- [ ] Validate combat feel through extended human play.

## Phase 2 — Combat

- [x] Fixed 120 Hz simulation with swept blade arcs and projectile collisions.
- [x] Alternating swings, finishers, knockback and directional trails.
- [x] Dash input buffer, blast cooldown and stage-specific finisher effects.
- [x] Distinct blast spreads and Eternal Blade shockwave.
- [ ] Review timing with real mouse and keyboard input on different machines.

## Phase 3 — Replayability

- [x] Locked enemy aim and ranged follow-up attacks.
- [x] Curated, shuffled wave formations.
- [x] Random blessings including finisher and spirit upgrades.
- [x] Optional challenge mode, separate high scores and persistent feats.
- [ ] Collect human feedback on challenge difficulty and upgrade choices.

## Phase 4 — Presentation

- [x] Directional sword trails, impact rings and damage border.
- [x] Distinct boss silhouettes and phase protection feedback.
- [x] Contrast backing for HUD and wave banners.
- [ ] Review visual readability during crowded encounters on physical displays.

## Phase 5 — Automated testing

- [x] Movement at 30, 60 and 144 fps, input transitions and pause.
- [x] Combat sweeps, projectile collision, upgrades and boss phase checks.
- [x] Settings persistence and score separation checks.
- [x] Chrome full run through real keyboard and mouse event handlers.
- [x] Chrome checks at 1280×800 and 640×480.

## Phase 6 — Performance and accessibility

- [x] Cache arena rendering and compact update arrays in place.
- [x] Cap particles and provide reduced motion, shake and volume controls.
- [x] Preserve canvas aspect ratio in short viewports.
- [x] Measure synchronous Canvas draw time in headless Chrome.
- [ ] Profile GPU time and test other browsers and lower-power hardware.

## Phase 7 — Balance

- [x] Add deterministic seeded bot simulations with upgrade priorities.
- [x] Increase boss health and protect phase transitions after short baseline encounters.
- [x] Move Eternal Blade unlock to level 8 to make it available before the final encounter.
- [x] Compare power, spirit and vitality builds and challenge mode.
- [ ] Validate progression, difficulty and accessibility with human playtests.

## Simulation notes

Run `node tests/simulate.cjs 1 2 3`. Set `BUILD=spirit` or `BUILD=vitality` to change upgrade priorities. Set `CHALLENGE=1` to simulate challenge mode.

The bot aims at the nearest enemy, strafes, uses abilities and selects blessings by priority. Its results describe this policy only. Human difficulty and accessibility remain unmeasured.

The initial ten-seed comparison gave 10 wins per build. Mean damage taken was 129.3 for power, 168.9 for spirit and 160.5 for vitality. Challenge mode averaged 161.9 damage across ten wins. Headless Chrome synchronous draw timings ranged from 0.19 to 0.77 ms in the local checks. These timings exclude GPU presentation.
