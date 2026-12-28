# The Spirit War · 7.0

## New operations

- Four factions compete over eight connected territories. Capitals remain
  protected, supplies constrain attacks, and five-turn truces change borders.
- Capture operations and battlefield operations use existing combat. Battlefield
  squads follow orders, turrets and cover are destructible, and commanders
  signal attacks while escorts remain alive.
- Twelve original story chapters track decisions and three endings.
  Envoy dialogue changes with shared missions. Trusted envoys can accompany
  the player and accept assist, guard and recall commands.
- The forge adds twelve recipes, three fragment types, two enhancement levels
  and two loadouts. Transactions validate resources and unique ownership.
- Six sword paths gain twelve optional war arts and ultimate timing choices.
  Eight endgame operations include raids, a tower, a daily dispatch, a restricted
  oath, a gauntlet and a finisher trial.
- A service record tracks damage, mitigation, victories, paths and recent runs.
  War saves support validated JSON export and confirmed import.

## Verification and performance

- Regression tests cover the old modes and the new war systems.
- The 2,000-seed policy simulation runs twelve turns per seed and checks
  deterministic results, valid capitals, resource bounds and save round trips.
- Chrome input tests cover mouse navigation, touch interaction, beacon capture,
  phased commander combat and hosting under `/Soulbound/`. Firefox passed.
  Safari automation was unavailable because remote automation was disabled.
- On an Apple M2 with headless Chrome, a battlefield profile measured
  synchronous draw p95 0.60 ms and update p95 0.20 ms. Across 180 animation
  intervals, p50 was 16.7 ms and p95 was 16.8 ms. These are local observations,
  not a guarantee of presented frame times on other machines.
- A Node CPU-only war benchmark measured update p95 of 0.415 ms with 50 actors,
  0.922 ms with 100 and 1.911 ms with 200. Each sample used 180 fixed steps after
  60 warmup steps. Spatial queries are shared for crowd steering and separation.
- Original sword assets and existing saves remain unchanged. War runs are
  excluded from the older replay format.

## Remaining validation

Human combat balance, long-session play, physical touch/controller hardware
and assistive-technology review remain open. Automated policy simulations
and emulated input cannot establish subjective difficulty or comfort.
