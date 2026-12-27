# World Beyond and Ascension engineering roadmap

The requested World Beyond expansion is the immediate branch scope. The Ascension section records the additional 5.0 scope from the brief. Checkboxes require implementation and passing evidence.

## Foundation

- [x] WB01 **Baseline regression** — Acceptance: Existing Node suites pass without changing save data.
- [x] WB02 **World data validation** — Acceptance: Reject duplicate region IDs and invalid links.
- [x] WB03 **World topology** — Acceptance: Every region is reachable from the starting region.
- [x] WB04 **World save schema** — Acceptance: Round-trip exploration data and recover corrupt storage.
- [x] WB05 **World state transitions** — Acceptance: Travel rejects locked or undiscovered destinations.
- [x] WB06 **World map controls** — Acceptance: Keyboard and pointer can select and travel to unlocked regions.

## World exploration

- [x] WB07 **Six region definitions** — Acceptance: Each region has its own palette, hazards and encounter pool.
- [x] WB08 **Discovery records** — Acceptance: First arrival persists discovery without duplicating rewards.
- [x] WB09 **Chapter gates** — Acceptance: Completing prerequisite objectives unlocks the next region.
- [x] WB10 **Regional hazards** — Acceptance: Telegraphed hazards respect safe zones and pause.
- [x] WB11 **Regional encounters** — Acceptance: Seeded encounters draw only from the region's allowed roster.
- [x] WB12 **Exploration objectives** — Acceptance: Optional objectives award progress once per region.
- [x] WB13 **Fast travel** — Acceptance: Travel restores a safe arrival and preserves campaign progress.
- [x] WB14 **World map presentation** — Acceptance: Map shows links, lock reasons and selected region.

## Rivals

- [x] WB15 **Rival definitions** — Acceptance: Eight rivals have distinct stats and attack policies.
- [x] WB16 **Rival state machine** — Acceptance: Transitions enforce windup, attack and recovery.
- [x] WB17 **Rival spacing** — Acceptance: Rivals retreat at unsafe distances and approach outside range.
- [x] WB18 **Style tracking** — Acceptance: Repeated attacks change the rival's measured response.
- [x] WB19 **Rival transformations** — Acceptance: Each rival transforms once at a documented threshold.
- [x] WB20 **Rival rematches** — Acceptance: Wins unlock rematches with bounded scaling.
- [x] WB21 **Rival validation** — Acceptance: All rivals can be defeated with each weapon path.

## Tournament

- [x] WB22 **Seeded brackets** — Acceptance: A seed reproduces the same valid elimination bracket.
- [x] WB23 **Qualifying rounds** — Acceptance: Qualification advances only after the required victories.
- [x] WB24 **Semifinal and final** — Acceptance: Bracket winners advance exactly once.
- [x] WB25 **Tournament difficulty** — Acceptance: Difficulty changes bounded opponent parameters.
- [x] WB26 **Tournament records** — Acceptance: Rankings persist independently of other modes.
- [x] WB27 **Tournament entry** — Acceptance: Title controls start, retry and leave a tournament.

## Story

- [x] WB28 **Chapter data** — Acceptance: Six chapters have valid prerequisites and reward definitions.
- [x] WB29 **Dialogue choices** — Acceptance: Choice IDs resolve to valid nodes and consequences.
- [x] WB30 **Sanctuary connections** — Acceptance: Existing NPCs expose chapter-aware dialogue.
- [x] WB31 **Story objectives** — Acceptance: Objective events advance only matching active quests.
- [x] WB32 **Story decisions** — Acceptance: Branch flags change a later encounter or reward.
- [x] WB33 **Story rewards** — Acceptance: Completed chapters pay rewards once across reloads.
- [x] WB34 **Story journal** — Acceptance: Search and filter active and completed objectives.
- [x] WB35 **Deadlock checks** — Acceptance: Every chapter remains completable for each decision branch.

## Combat and customization

- [x] WB36 **Directional defense** — Acceptance: Front blocks and rear attacks resolve differently.
- [x] WB37 **Perfect dodge** — Acceptance: A timed dodge awards one counter and rejects late inputs.
- [x] WB38 **Weapon clashes** — Acceptance: Simultaneous guarded attacks resolve once without damage loops.
- [x] WB39 **Aerial strikes** — Acceptance: Air-step attacks use bounded displacement and collision.
- [x] WB40 **Environmental strikes** — Acceptance: Arena interactables respond to attacks once per cooldown.
- [x] WB41 **Weapon modifiers** — Acceptance: Each modifier has a measurable benefit and cost.
- [x] WB42 **Ability loadouts** — Acceptance: Invalid duplicate selections are rejected.
- [x] WB43 **Weapon inspection** — Acceptance: Show selected path, modifiers and artwork fallback.

## Presentation and replay

- [x] WB44 **Regional ambience** — Acceptance: Region changes select distinct bounded audio voices.
- [x] WB45 **Weather rendering** — Acceptance: Reduced motion suppresses decorative movement.
- [x] WB46 **Responsive controls** — Acceptance: Menus remain usable at narrow viewport sizes.
- [x] WB47 **Controller navigation** — Acceptance: Gamepad can enter and leave each new menu.
- [x] WB48 **Input recording** — Acceptance: Record tick-indexed inputs and seed with a size cap.
- [x] WB49 **Replay playback** — Acceptance: Pause, seek and speed controls preserve simulation ticks.
- [x] WB50 **Replay determinism** — Acceptance: Matching seed and inputs yield matching state hashes.
- [x] WB51 **Battle analytics** — Acceptance: Summary reports damage, abilities and survival.

## Ascension extensions

- [x] WB52 **Eight connected regions** — Acceptance: Validate eight-region graph connectivity and gates.
- [x] WB53 **Twelve chapters** — Acceptance: All twelve chapters have reachable objectives and rewards.
- [x] WB54 **Hidden routes** — Acceptance: Discovery flags reveal optional routes without softlocks.
- [x] WB55 **Environmental puzzles** — Acceptance: Each puzzle has a deterministic solvable state.
- [x] WB56 **Adaptive formations** — Acceptance: Enemies coordinate positions without overlapping attack slots.
- [x] WB57 **Branching transformations** — Acceptance: Each path offers mutually exclusive form choices.
- [x] WB58 **Eight raid bosses** — Acceptance: Each raid has multiple telegraphed phases and distinct mechanics.
- [x] WB59 **Raid practice** — Acceptance: Practice supports difficulty and isolated encounter records.
- [x] WB60 **Multi-floor dungeons** — Acceptance: Every floor connects to its next exit.
- [x] WB61 **Generation algorithms** — Acceptance: Two algorithms generate deterministic traversable layouts.
- [x] WB62 **Dungeon locks and keys** — Acceptance: Every required key is reachable before its lock.
- [x] WB63 **Dungeon secrets and traps** — Acceptance: Secrets and traps persist without blocking progression.
- [x] WB64 **Shareable codes** — Acceptance: Round-trip seed and generation version through validated codes.
- [x] WB65 **Dungeon seed validation** — Acceptance: Check at least 2,000 seeds for connectivity and progression.
- [x] WB66 **Item affix generation** — Acceptance: Seeded affixes respect rarity and slot rules.
- [x] WB67 **Crafting transactions** — Acceptance: Craft, dismantle and upgrade consume inputs atomically.
- [x] WB68 **Inventory management** — Acceptance: Sort, filter and compare without changing item identity.
- [x] WB69 **Merchant economy** — Acceptance: Prices and resource rewards cannot duplicate on reload.
- [x] WB70 **NPC reputation** — Acceptance: Decisions affect relationships and available rewards.
- [x] WB71 **Daily challenges** — Acceptance: UTC date yields reproducible offline challenge seeds.
- [x] WB72 **Boss rush and restrictions** — Acceptance: Restricted loadouts persist across encounter transitions.
- [x] WB73 **Release evidence** — Acceptance: Static browser smoke tests and documented limitations pass.


## Evidence and scope

- Content, chapters, journal, travel and objective checks: `tests/world-data.cjs`,
  `tests/world-beyond.cjs`, `tests/challenges.cjs`.
- Combat, formation slots, conduits and form branches: `tests/world-tactics.cjs`,
  `tests/world-branches.cjs`, existing combat suites.
- Raids and practice: `tests/raids.cjs`; six paths against eight rivals and raids
  are exercised by the deterministic `tests/raid-simulate.cjs` policy.
- Expeditions: `tests/expedition.cjs` and the extended
  `node tests/expedition-seeds.cjs 2000` run. Seeds alternate algorithms and cycle floors.
- Forge, inventory and purchases: `tests/forge.cjs`, `tests/merchant-economy.cjs`.
- Presentation and input: Chrome smoke, Firefox WebDriver, controller mapping tests,
  and `node tests/capture-demo.cjs` touch emulation.
- Human combat feel, real controllers and Safari remain unverified. Replay excludes
  dungeon and trial runs. See DEVELOPMENT.md for measurements and limitations.
