# Soulbound 6.0 · Living Combat

## Changes

- Added explicit attack phases, swept sword collision, buffered attacks, directional counters, bounded impact and poise. Ordinary attacks can dash-cancel during startup or late recovery. Air-step attacks retain their recovery commitment.
- Added visible-threat enemy decisions, flank positioning, defensive tells and cooldowns. Enemies do not read future inputs.
- Added six chain profiles and finishers, form movement tradeoffs and mastery integration. Existing weapon artwork remains in place.
- Added a shared build modifier resolver, synergy checks, upgrade previews, summary and optional PNG upgrade icons.
- Added boss affinities, interrupt and punish windows, and destructible arena resonance nodes. Realm boss health increased by 25% after scripted fights ended quickly.
- Added a seeded combat laboratory with overlays, resource tracking and comparisons. Open it with 0 on the title screen.
- Added a reusable swept-projectile spatial grid, tapered sword sweeps and clearer menu focus states. Reduced-motion mode suppresses the new sweep.

## Architecture

`js/living-combat.js` owns timing, impact and enemy decisions. `js/boss-combat.js`
handles bounded boss reactions in arena encounters. Dungeon seals and raid pillars retain their own counterplay. `js/builds.js` resolves modifiers.
`js/combat-lab.js` owns isolated lab state. `js/spatial.js` supplies the
broad phase; exact collision tests still determine hits and preserve enemy order.
The existing game loop, modes, save formats and local artwork remain in use.

## Validation and measurements

- 81 regression suites passed including Chrome smoke tests. Firefox WebDriver
  passed. Safari WebDriver timed out and remains unverified.
- 500 seeded swept-shot queries matched brute force, including negative cells.
- 1,000 seeded scripted encounters covered six paths, six realm bosses and four
  mixed-enemy scenarios at levels 3, 6 and 8. All won, with zero timeouts.
  A separate 48-run raid policy covered six paths against eight rivals and won
  all 48. These are automated policies with perfect targeting, not human results.
- Realm boss health was raised after the first 1,000 runs. Mean encounter times
  by path rose from 5.5–7.5 seconds to 6.1–8.5 seconds across the mixed workload.
  All paths still won, so human challenge remains an open balance question.

Local CPU microbenchmark, 80 swept shots per query batch. Times include grid
construction. Heap deltas are noisy post-GC process heap samples.

| Enemies | Brute force ms | Grid ms | Update ms | Heap delta KiB |
| --- | ---: | ---: | ---: | ---: |
| 50 | 1.142 | 0.182 | 0.326 | 265 |
| 100 | 2.251 | 0.260 | 1.228 | 145 |
| 200 | 5.058 | 0.412 | 3.068 | 145 |

Headless Chrome on Apple M2, 180 animation intervals per workload. Synchronous
Canvas submission excludes GPU presentation. Frame pacing depends on the host.

| Enemies | Draw p95 ms | Update p95 ms | Frame p50 / p95 ms | Heap MiB |
| --- | ---: | ---: | ---: | ---: |
| 50 | 0.6 | 2.1 | 16.7 / 33.3 | 3.5 |
| 100 | 0.6 | 0.9 | 33.3 / 33.4 | 4.4 |
| 200 | 0.8 | 2.3 | 50.0 / 66.6 | 3.9 |

These are local samples, not a guaranteed frame rate or whole-game speedup.
Run the commands in README to reproduce. Human combat feel, difficulty, audio,
screen readers, Safari and physical controllers still need validation.
