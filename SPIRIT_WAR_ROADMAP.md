# Soulbound 7.0 · The Spirit War

Each item has an observable acceptance criterion. Checked items describe the
implementation on this branch. Unchecked items remain release work.

## Architecture and compatibility

- [x] 01. Select the most complete compatible branch. Acceptance: Living Combat and Armory commits remain ancestors.
- [x] 02. Isolate war persistence. Acceptance: a war save never writes to dungeon or world save keys.
- [x] 03. Reuse combat resolution. Acceptance: war hits use the existing damage and defeat pipeline.
- [x] 04. Preserve existing modes. Acceptance: the full existing regression suite passes.
- [x] 05. Retain artwork. Acceptance: original sword files remain unchanged and load through the existing manifest.

## Factions and borders

- [x] 06. Author four faction identities. Acceptance: every faction has a unique ID, color, doctrine and capital.
- [x] 07. Define alliances. Acceptance: each faction's ally relation is symmetric.
- [x] 08. Track reputation and ranks. Acceptance: victories cross rank thresholds and losses reduce standing.
- [x] 09. Simulate contested borders. Acceptance: identical seeds and decisions produce identical ownership.
- [x] 10. Protect capitals. Acceptance: 500 turns cannot remove any faction's capital.

## Operations

- [x] 11. Generate legal operations. Acceptance: defend only owned regions and contest only adjacent non-capitals.
- [x] 12. Implement beacon capture. Acceptance: proximity and enemy clearance are required for capture.
- [x] 13. Add commander encounters. Acceptance: the third sector spawns a phased rival and victory grants rewards.
- [x] 14. Persist consequences. Acceptance: wins change ownership and reputation, losses do not grant rewards.
- [x] 15. Support retry. Acceptance: a changed border cannot launch an invalid operation.

## NPCs and companions

- [x] 16. Rotate envoy duties. Acceptance: turn and faction determine an envoy's duty without wall-clock time.
- [x] 17. Remember shared missions. Acceptance: successful operations increment persistent envoy memory.
- [x] 18. Unlock companions. Acceptance: trusted faction standing is required to recruit.
- [x] 19. Implement commands. Acceptance: assist, guard and recall cycle during a war run.
- [x] 20. Bound support. Acceptance: assist costs spirit and uses a cooldown without triggering sword chains.

## Supply and diplomacy

- [x] 21. Award faction marks. Acceptance: successful missions grant marks only once per result.
- [x] 22. Sell supplies. Acceptance: purchases validate cost and capacity before changing balances.
- [x] 23. Consume supplies. Acceptance: deployment consumes one ration and clamps restored resources.
- [x] 24. Apply hostility. Acceptance: supporting a faction reduces hostile reputation within bounds.
- [ ] 25. Add negotiated alliances. Acceptance: a paid truce expires after a fixed number of turns and survives reload.

## Campaign

- [x] 26. Author twelve original chapters. Acceptance: every chapter has a faction, briefing and two decisions.
- [x] 27. Gate chapter progression. Acceptance: later chapters cannot be started before their predecessors.
- [x] 28. Persist choices. Acceptance: replay preserves the original decision and cannot duplicate its reward.
- [x] 29. Add searchable journal. Acceptance: matching names, briefings, factions and choices are returned.
- [x] 30. Resolve endings. Acceptance: twelve choices produce one of three deterministic endings.

## Battlefield

- [x] 31. Add multi-point capture. Acceptance: every required point must be secured before advancing.
- [x] 32. Move allied formations. Acceptance: three support squads maintain separate slots around their order target.
- [x] 33. Add tactical orders. Acceptance: rally, advance and hold change squad behavior.
- [x] 34. Limit reinforcements. Acceptance: at most two reinforcement groups spawn per sector.
- [x] 35. Add destructible turrets. Acceptance: telegraphed danger stops when three sword hits destroy a turret.

## Weapon mastery

- [x] 36. Track six weapon paths. Acceptance: each path stores separate charged and finisher counts.
- [x] 37. Unlock branches. Acceptance: three finishers unlock either of two techniques.
- [x] 38. Implement twelve techniques. Acceptance: each technique applies its documented bounded effect.
- [x] 39. Limit technique triggers. Acceptance: one swing cannot trigger twice and effects respect cooldown.
- [x] 40. Modify ultimate duration. Acceptance: three charged hits unlock branch duration tradeoffs in war only.

## Equipment

- [x] 41. Author faction recipes. Acceptance: twelve recipes resolve to valid registered items.
- [x] 42. Validate crafting. Acceptance: insufficient marks or shards leave all balances unchanged.
- [x] 43. Prevent duplication. Acceptance: each crafted ID can be owned once.
- [x] 44. Apply equipped stats. Acceptance: war deployments receive valid equipped slot bonuses.
- [x] 45. Save loadouts. Acceptance: two presets reference owned items without creating copies.
- [ ] 46. Add material-specific recipes. Acceptance: three distinct material costs change crafting eligibility.
- [ ] 47. Add item enhancement. Acceptance: upgrade costs and maximum levels are validated atomically.
- [ ] 48. Display stat deltas. Acceptance: comparison shows signed differences for every affected slot stat.

## Tactical combat

- [ ] 49. Add cover line of sight. Acceptance: ranged attacks stop at intact cover and pass through destroyed cover.
- [ ] 50. Add directional cover damage. Acceptance: rear hits bypass the cover shield while frontal hits consume it.
- [ ] 51. Coordinate commander attacks. Acceptance: a commander signals one bounded squad attack with visible timing.
- [ ] 52. Combine status effects safely. Acceptance: simultaneous frost and burn resolve once without recursive damage.
- [ ] 53. Validate boss counterplay. Acceptance: every commander pattern has a readable warning and safe response.

## Endgame

- [ ] 54. Add faction war challenges. Acceptance: four distinct objectives award separate records.
- [ ] 55. Add multi-stage spirit raids. Acceptance: phase transitions preserve remaining resources and never softlock.
- [ ] 56. Add challenge towers. Acceptance: a seed reproduces floor layouts and exits remain reachable.
- [ ] 57. Add daily objectives. Acceptance: UTC date selects the same objective for all local time zones.
- [ ] 58. Add restricted weapons. Acceptance: restrictions apply only during the challenge and restore afterward.

## Progress and analytics

- [ ] 59. Aggregate player profile. Acceptance: completed runs record faction, path and outcome without double counting.
- [ ] 60. Track damage received. Acceptance: blocked damage and actual health loss have separate totals.
- [ ] 61. Compare builds. Acceptance: two completed runs show damage, time and survival metrics.
- [ ] 62. Categorize achievements. Acceptance: unlocks persist and each achievement is granted once.
- [ ] 63. Add run analytics. Acceptance: result screen explains objectives, rewards and damage sources.

## Interface and accessibility

- [x] 64. Expose command board. Acceptance: native menu buttons and keyboard launch war missions.
- [x] 65. Expose war submenus. Acceptance: journal, forge and mastery can be opened and exited.
- [ ] 66. Add interactive territory map. Acceptance: select every territory and inspect owner and adjacent routes.
- [ ] 67. Improve battle warnings. Acceptance: turret and capture warnings remain readable at 390px width.
- [ ] 68. Verify controller navigation. Acceptance: all war menus and commands work without a keyboard.
- [ ] 69. Verify reduced motion. Acceptance: war effects respect the existing reduced-motion setting.

## Save reliability

- [x] 70. Validate war saves. Acceptance: malformed values cannot create invalid owners or equipment.
- [x] 71. Recover backup saves. Acceptance: a corrupt primary loads the last valid backup.
- [ ] 72. Export war progress. Acceptance: downloaded data round-trips through validation without credentials.
- [ ] 73. Import war progress. Acceptance: invalid imports leave the current save unchanged.
- [ ] 74. Test old save migration. Acceptance: pre-war world and dungeon saves load unchanged.

## Performance and verification

- [ ] 75. Profile simulation costs. Acceptance: publish reproducible CPU timings and workload details.
- [ ] 76. Stress 50/100/200 actors. Acceptance: report update cost and collision parity at each size.
- [ ] 77. Profile live frames. Acceptance: report frame intervals separately from synchronous draw cost.
- [ ] 78. Run 2,000 seeded simulations. Acceptance: check ownership, rewards, progression and determinism.
- [ ] 79. Exercise browser input. Acceptance: keyboard and pointer tests traverse war menus and a mission.
- [ ] 80. Verify cross-browser. Acceptance: report Chrome, Firefox and Safari availability and results.
- [ ] 81. Verify static hosting. Acceptance: all scripts and original artwork load under a subdirectory.
- [ ] 82. Run all regressions. Acceptance: existing and new suites pass without modifying old saves.
- [ ] 83. Capture release screenshots. Acceptance: show command board, forge and battlefield in a real browser.
- [ ] 84. Conduct human playtest. Acceptance: record observed difficulty, readability and device feedback.
- [ ] 85. Publish release notes. Acceptance: README lists controls, architecture, tests and known limitations.
