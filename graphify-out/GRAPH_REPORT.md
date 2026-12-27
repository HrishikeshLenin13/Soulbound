# Graph Report - Soulbound  (2026-12-26)

## Corpus Check
- 10 files · ~6,295 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 97 nodes · 161 edges · 9 communities (8 shown, 1 thin omitted)
- Extraction: 76% EXTRACTED · 24% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.79)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cf879053`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Enemy|Enemy]]
- [[_COMMUNITY_game.js|game.js]]
- [[_COMMUNITY_Player|Player]]
- [[_COMMUNITY_Particle|Particle]]
- [[_COMMUNITY_ui.js|ui.js]]
- [[_COMMUNITY_Soulbound|Soulbound]]
- [[_COMMUNITY_abilities.js|abilities.js]]
- [[_COMMUNITY_combat.js|combat.js]]
- [[_COMMUNITY_audio.js|audio.js]]

## God Nodes (most connected - your core abstractions)
1. `updatePlaying()` - 16 edges
2. `Player` - 11 edges
3. `drawScene()` - 10 edges
4. `playTone()` - 9 edges
5. `resolveHit()` - 8 edges
6. `resolveProjectileHits()` - 8 edges
7. `Boss` - 8 edges
8. `spawnParticles()` - 8 edges
9. `startScreenShake()` - 7 edges
10. `Enemy` - 6 edges

## Surprising Connections (you probably didn't know these)
- `updatePlaying()` --calls--> `swordAttack()`  [INFERRED]
  js/game.js → js/combat.js
- `updatePlaying()` --calls--> `updateProjectiles()`  [INFERRED]
  js/game.js → js/combat.js
- `drawScene()` --calls--> `drawProjectiles()`  [INFERRED]
  js/game.js → js/combat.js
- `updatePlaying()` --calls--> `separateEnemies()`  [INFERRED]
  js/game.js → js/enemies.js
- `updatePlaying()` --calls--> `updateFloaters()`  [INFERRED]
  js/game.js → js/particles.js

## Import Cycles
- None detected.

## Communities (9 total, 1 thin omitted)

### Community 0 - "Enemy"
Cohesion: 0.17
Nodes (4): Boss, Enemy, ENEMY_TYPES, separateEnemies()

### Community 1 - "game.js"
Cohesion: 0.17
Nodes (17): spawnWave(), beginBoss(), beginWave(), canvas, ctx, drawArena(), endRun(), game (+9 more)

### Community 2 - "Player"
Cohesion: 0.19
Nodes (3): BLADE_ORDER, BLADE_STATS, Player

### Community 4 - "ui.js"
Cohesion: 0.44
Nodes (8): drawScene(), drawBar(), drawEndScreen(), drawHud(), drawOverlay(), drawPauseScreen(), drawTitleScreen(), drawWaveBanner()

### Community 5 - "Soulbound"
Cohesion: 0.40
Nodes (4): Development checklist, Planned mechanics, Run locally, Soulbound

### Community 6 - "abilities.js"
Cohesion: 0.21
Nodes (10): castEnergyBlast(), awardDefeat(), resolveHit(), resolveProjectileHits(), drawFloaters(), screenShake, spawnDamageNumber(), spawnParticles() (+2 more)

### Community 7 - "combat.js"
Cohesion: 0.40
Nodes (5): angleDiff(), checkSwordHit(), drawProjectiles(), swordAttack(), updateProjectiles()

### Community 8 - "audio.js"
Cohesion: 0.38
Nodes (9): getAudioContext(), playBlastSound(), playDashSound(), playHitSound(), playHurtSound(), playKillSound(), playSwingSound(), playTone() (+1 more)

## Knowledge Gaps
- **12 isolated node(s):** `ENEMY_TYPES`, `canvas`, `ctx`, `keys`, `mouse` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `updatePlaying()` connect `game.js` to `audio.js`, `Enemy`, `abilities.js`, `combat.js`?**
  _High betweenness centrality (0.374) - this node is a cross-community bridge._
- **Why does `playHurtSound()` connect `audio.js` to `Player`?**
  _High betweenness centrality (0.236) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `updatePlaying()` (e.g. with `playSwingSound()` and `checkSwordHit()`) actually correct?**
  _`updatePlaying()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `drawScene()` (e.g. with `drawProjectiles()` and `drawFloaters()`) actually correct?**
  _`drawScene()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `resolveHit()` (e.g. with `playHitSound()` and `playKillSound()`) actually correct?**
  _`resolveHit()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ENEMY_TYPES`, `canvas`, `ctx` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._