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
- [ ] WB21 **Rival validation** — Acceptance: All rivals can be defeated with each weapon path.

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

- [ ] WB36 **Directional defense** — Acceptance: Front blocks and rear attacks resolve differently.
- [ ] WB37 **Perfect dodge** — Acceptance: A timed dodge awards one counter and rejects late inputs.
- [ ] WB38 **Weapon clashes** — Acceptance: Simultaneous guarded attacks resolve once without damage loops.
- [ ] WB39 **Aerial strikes** — Acceptance: Air-step attacks use bounded displacement and collision.
- [ ] WB40 **Environmental strikes** — Acceptance: Arena interactables respond to attacks once per cooldown.
- [ ] WB41 **Weapon modifiers** — Acceptance: Each modifier has a measurable benefit and cost.
- [ ] WB42 **Ability loadouts** — Acceptance: Invalid duplicate selections are rejected.
- [ ] WB43 **Weapon inspection** — Acceptance: Show selected path, modifiers and artwork fallback.

## Presentation and replay

- [ ] WB44 **Regional ambience** — Acceptance: Region changes select distinct bounded audio voices.
- [ ] WB45 **Weather rendering** — Acceptance: Reduced motion suppresses decorative movement.
- [ ] WB46 **Responsive controls** — Acceptance: Menus remain usable at narrow viewport sizes.
- [ ] WB47 **Controller navigation** — Acceptance: Gamepad can enter and leave each new menu.
- [ ] WB48 **Input recording** — Acceptance: Record tick-indexed inputs and seed with a size cap.
- [ ] WB49 **Replay playback** — Acceptance: Pause, seek and speed controls preserve simulation ticks.
- [ ] WB50 **Replay determinism** — Acceptance: Matching seed and inputs yield matching state hashes.
- [ ] WB51 **Battle analytics** — Acceptance: Summary reports damage, abilities and survival.

## Ascension extensions

- [ ] WB52 **Eight connected regions** — Acceptance: Validate eight-region graph connectivity and gates.
- [ ] WB53 **Twelve chapters** — Acceptance: All twelve chapters have reachable objectives and rewards.
- [ ] WB54 **Hidden routes** — Acceptance: Discovery flags reveal optional routes without softlocks.
- [ ] WB55 **Environmental puzzles** — Acceptance: Each puzzle has a deterministic solvable state.
- [ ] WB56 **Adaptive formations** — Acceptance: Enemies coordinate positions without overlapping attack slots.
- [ ] WB57 **Branching transformations** — Acceptance: Each path offers mutually exclusive form choices.
- [ ] WB58 **Eight raid bosses** — Acceptance: Each raid has multiple telegraphed phases and distinct mechanics.
- [ ] WB59 **Raid practice** — Acceptance: Practice supports difficulty and isolated encounter records.
- [ ] WB60 **Multi-floor dungeons** — Acceptance: Every floor connects to its next exit.
- [ ] WB61 **Generation algorithms** — Acceptance: Two algorithms generate deterministic traversable layouts.
- [ ] WB62 **Dungeon locks and keys** — Acceptance: Every required key is reachable before its lock.
- [ ] WB63 **Dungeon secrets and traps** — Acceptance: Secrets and traps persist without blocking progression.
- [ ] WB64 **Shareable codes** — Acceptance: Round-trip seed and generation version through validated codes.
- [ ] WB65 **Dungeon seed validation** — Acceptance: Check at least 2,000 seeds for connectivity and progression.
- [ ] WB66 **Item affix generation** — Acceptance: Seeded affixes respect rarity and slot rules.
- [ ] WB67 **Crafting transactions** — Acceptance: Craft, dismantle and upgrade consume inputs atomically.
- [ ] WB68 **Inventory management** — Acceptance: Sort, filter and compare without changing item identity.
- [ ] WB69 **Merchant economy** — Acceptance: Prices and resource rewards cannot duplicate on reload.
- [ ] WB70 **NPC reputation** — Acceptance: Decisions affect relationships and available rewards.
- [ ] WB71 **Daily challenges** — Acceptance: UTC date yields reproducible offline challenge seeds.
- [ ] WB72 **Boss rush and restrictions** — Acceptance: Restricted loadouts persist across encounter transitions.
- [ ] WB73 **Release evidence** — Acceptance: Static browser smoke tests and documented limitations pass.

