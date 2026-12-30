function drawBar(context, x, y, width, height, ratio, fill, label, valueText) {
  const value = Math.max(0, Math.min(1, ratio));
  context.font = "600 13px system-ui";
  context.fillStyle = INK;
  context.textAlign = "left";
  context.fillText(label, x, y, width - 38);
  context.textAlign = "right";
  context.fillText(valueText, x + width, y);
  context.fillStyle = "#c5bfaf";
  context.fillRect(x, y + 5, width, height);
  context.fillStyle = fill;
  context.fillRect(x, y + 5, width * value, height);
}

function drawHud(context, player, waveNumber, score, highScore, cooldowns) {
  context.save();
  const path = activeAwakening(player);
  const awakening = player.awakening;
  context.fillStyle = "rgba(244,241,232,.96)";
  context.fillRect(14, 12, 211, 136);
  context.fillRect(818, 12, 128, 67);
  drawBar(context, 25, 32, 189, 6, player.health / player.maxHealth, "#963f36",
    "Vitality", Math.ceil(player.health) + "/" + player.maxHealth);
  drawBar(context, 25, 55, 189, 5, player.energy / player.maxEnergy, STEEL,
    "Spirit", Math.floor(player.energy) + "/" + player.maxEnergy);
  drawBar(context, 25, 78, 189, 3, player.experience / player.xpToNext, BRONZE,
    "Level " + player.level, player.experience + "/" + player.xpToNext);
  context.textAlign = "left";
  context.fillStyle = INK;
  context.font = "600 14px " + DISPLAY_FONT;
  const form = ["Sealed", "Awakened", "Ultimate"][awakening?.form || 0];
  context.fillText(path ? path.name + " / " + form : player.bladeStage, 25, 103, 189);
  context.font = "12px system-ui";
  let readiness = player.canTransform() ? "Evolution ready" : "Dash ready";
  if (path && awakening.form) readiness = form + " · " + Math.ceil(awakening.remaining) + "s";
  else if (path && awakening.cooldown > 0) readiness = "Form recovery · " + Math.ceil(awakening.cooldown) + "s";
  else if (path) readiness = player.level < 3 ? "Awakening at level 3" : "Awakening costs 24 spirit";
  const dash = player.dashCooldown > 0 ? player.dashCooldown.toFixed(1) + "s" : "ready";
  context.fillText(readiness === "Dash ready" ? (player.element || "Original blade") : readiness, 25, 121, 189);
  context.fillText("Dash " + dash + "  /  Blast " + player.blastCost + " spirit", 25, 138, 189);
  if (path && (awakening.stepCooldown > 0 || awakening.chargeCooldown > 0)) {
    context.fillStyle = "rgba(244,241,232,.96)";
    context.fillRect(14, 148, 211, 20);
    context.fillStyle = INK;
    context.fillText("Step " + awakening.stepCooldown.toFixed(1) + "s  /  Charge " + awakening.chargeCooldown.toFixed(1) + "s", 25, 162, 189);
  }

  context.textAlign = "right";
  const war = game.worldRun;
  const waveLabel = war?.kind === "war" ?
    "Sector " + waveNumber + "/" + (war.endgame ? WAR_ENDGAMES[war.endgame.type].stages : 3) :
    (game.runType === "dungeon" ? "Room " : "Wave ") + waveNumber;
  context.fillText(waveLabel, 934, 32);
  context.fillText("Score " + score + " / " + highScore, 934, 50, 109);
  if (cooldowns?.combo >= 3) context.fillText(cooldowns.combo + " combo", 934, 68);
  if (cooldowns?.bossHealth) {
    const boss = cooldowns.bossHealth;
    context.fillStyle = PAPER;
    context.fillRect(325, 12, 310, 43);
    drawBar(context, 339, 31, 282, 5, boss.current / boss.max, "#963f36",
      boss.name || "Soul Warden", "Phase " + boss.phase);
  }
  context.restore();
}

function drawOverlay(context, title, lines) {
  context.save();
  context.fillStyle = "rgba(41,45,50,.38)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  const width = 716;
  const height = Math.min(508, 128 + lines.length * 25);
  const x = 54, y = Math.floor((GAME_HEIGHT - height) / 2);
  context.fillStyle = PAPER;
  context.fillRect(x, y, width, height);
  context.fillStyle = INK;
  context.textAlign = "left";
  context.font = "500 41px " + DISPLAY_FONT;
  context.fillText(title, x + 33, y + 62, width - 66);
  context.font = "16px system-ui";
  lines.forEach((line, index) => context.fillText(line, x + 35, y + 100 + index * 25, width - 70));
  context.restore();
}

function drawPauseScreen(context) {
  drawOverlay(context, "Paused", ["P / Escape to resume. O for settings. T for title."], "#f8fafc");
}

function drawEndScreen(context, score, highScore, won, runType = "classic") {
  drawOverlay(
    context,
    won ? "The blade remembers" : "The binding broke",
    [
      won ? (runType === "dungeon" ? "The vault is yours. Gold converted to score." :
        runType === "adventure" ? "The Celestial Throne falls silent." : "The Soul Warden falls. You endured.") : "The arena claims another spirit.",
      `Score ${score}   ·   Best ${highScore}`,
      "R or click to restart  ·  T for title",
    ],
    won ? "#f2d190" : "#fb7185"
  );
}

function drawWaveBanner(context, text, alpha) {
  if (alpha <= 0) return;
  context.save();
  context.globalAlpha = Math.min(1, alpha * 2);
  context.textAlign = "center";
  context.fillStyle = "rgba(41,45,50, 0.82)";
  context.fillRect(GAME_WIDTH / 2 - 180, 116, 360, 46);
  context.fillStyle = "#f2d190";
  context.fillRect(GAME_WIDTH / 2 - 180, 116, 360, 2);
  context.fillStyle = "#f8fafc";
  context.font = "bold 22px Trebuchet MS, sans-serif";
  context.fillText(text, GAME_WIDTH / 2, 146);
  context.restore();
}


function drawBossPreview(context, boss) {
  const preview = bossPreview(boss);
  if (!preview) return;
  context.save();
  context.textAlign = "center";
  context.font = "13px Trebuchet MS, sans-serif";
  context.fillStyle = "rgba(41,45,50, 0.88)";
  context.fillRect(GAME_WIDTH / 2 - 260, 164, 520, 25);
  context.fillStyle = "#f8fafc";
  context.fillText(preview, GAME_WIDTH / 2, 181);
  context.restore();
}

function threatIndicator(shot, width, height) {
  if (shot.owner !== "enemy" || shot.life <= 0) return null;
  if (shot.x >= 0 && shot.x <= width && shot.y >= 0 && shot.y <= height) return null;
  // Show only projectiles that will enter the arena soon.
  const horizon = Math.min(1.2, shot.life);
  for (let i = 1; i <= 12; i++) {
    const t = horizon * i / 12;
    const x = shot.x + shot.vx * t, y = shot.y + shot.vy * t;
    if (x >= 0 && x <= width && y >= 0 && y <= height) {
      return { x: Math.max(16, Math.min(width - 16, shot.x)),
        y: Math.max(16, Math.min(height - 16, shot.y)), angle: Math.atan2(shot.vy, shot.vx) };
    }
  }
  return null;
}

function drawThreatIndicators(context, shots) {
  for (const shot of shots) {
    const marker = threatIndicator(shot, GAME_WIDTH, GAME_HEIGHT);
    if (!marker) continue;
    context.save();
    context.translate(marker.x, marker.y);
    context.rotate(marker.angle);
    context.fillStyle = "#fb7185";
    context.strokeStyle = "#160a16";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(8, 0); context.lineTo(-6, -6); context.lineTo(-6, 6);
    context.closePath(); context.stroke(); context.fill();
    context.restore();
  }
}

function drawOptionalHunt(context, state) {
  if (state.bossActive || state.dungeon) return;
  context.save();
  context.textAlign = "center";
  context.font = "13px Trebuchet MS, sans-serif";
  context.fillStyle = "#fde68a";
  const hunt = state.objective;
  const label = !state.objectiveUsed ? "F  Optional elite hunt" :
    hunt?.status === "active" ? "Hunt the elite  ·  " + Math.ceil(hunt.remaining) + "s" :
    hunt?.status === "complete" ? "Hunt complete" : "Hunt expired";
  context.fillStyle = PAPER;
  context.fillRect(GAME_WIDTH / 2 - 103, GAME_HEIGHT - 34, 206, 26);
  context.fillStyle = INK;
  context.fillText(label, GAME_WIDTH / 2, GAME_HEIGHT - 16);
  if (hunt?.status === "active" && hunt.target.alive) {
    context.strokeStyle = "#fde68a";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(hunt.target.x, hunt.target.y, hunt.target.radius + 7, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();
}

function drawRunSummary(context, state) {
  context.save();
  context.textAlign = "center";
  context.font = "14px Trebuchet MS, sans-serif";
  context.fillStyle = "#a5f3fc";
  if (!state.showSummary) {
    context.fillText("U  Run summary", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 108);
  } else {
    context.fillStyle = "rgba(41,45,50, 0.96)";
    context.fillRect(180, 85, 600, 370);
    context.fillStyle = "#f8fafc";
    context.font = "bold 24px Trebuchet MS, sans-serif";
    context.fillText("Run summary  ·  U to close", GAME_WIDTH / 2, 120);
    context.font = "15px Trebuchet MS, sans-serif";
    const sources = Object.entries(state.player.damageBySource).sort((a, b) => b[1] - a[1]).slice(0, 5);
    context.fillText("Damage taken", GAME_WIDTH / 2, 155);
    context.fillText(sources.length ? sources.map(([name, value]) => name + " " + Math.round(value)).join("  ·  ") : "None", GAME_WIDTH / 2, 180, 560);
    context.fillText("Blessings", GAME_WIDTH / 2, 220);
    const history = state.buildHistory;
    if (!history.length) context.fillText("None selected", GAME_WIDTH / 2, 248);
    for (let i = 0; i < Math.min(history.length, 18); i += 3) {
      context.fillText(history.slice(i, i + 3).join("  ·  "), GAME_WIDTH / 2, 248 + Math.floor(i / 3) * 27, 560);
    }
    if (history.length > 18) context.fillText("+" + (history.length - 18) + " more", GAME_WIDTH / 2, 430);
  }
  context.restore();
}

function drawCosmeticScreen(context, state) {
  const trail = state.cosmeticCategory === 1;
  const item = trail ? TRAIL_STYLES[state.trailSelection] : COSMETICS[state.cosmeticSelection];
  const selected = trail ? state.trailSelection : state.cosmeticSelection;
  const equipped = trail ? state.profile.trail : state.profile.cosmetic;
  const unlocked = item.requirement(state.profile);
  drawOverlay(context, trail ? "Sword trail" : "Blade appearance", [
    item.name + (equipped === selected ? "  ·  Equipped" : ""),
    unlocked ? "Unlocked" : "Locked  ·  " + item.unlock,
    "Up / Down category  ·  Left / Right browse  ·  Enter equip",
    "Escape to return",
  ], item.color || "#e3c99a");
}

function drawRealmRecords(context, state) {
  const mode = ["classic", "adventure", "endless"][state.recordMode];
  const realm = mode === "classic" ? -1 : state.recordRealm;
  const record = state.profile.realmRecords[mode + ":" + realm];
  drawOverlay(context, "Realm records", [
    mode + "  ·  " + (realm < 0 ? "Classic arena" : REALMS[realm].name),
    record ? "Best score " + record.score + "  ·  Wave " + record.wave : "No record yet",
    "Left / Right mode  ·  Up / Down realm  ·  Escape return",
  ], "#a5f3fc");
}

// Draw an outline and a segmented inner stroke so warnings survive bright palettes.
function strokeWarningPath(context, color = "#ffffff") {
  context.save();
  context.globalAlpha = 1;
  context.strokeStyle = "#160b1a";
  context.lineWidth = 6;
  context.stroke();
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.setLineDash([7, 4]);
  context.stroke();
  context.restore();
}
