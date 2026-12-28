function drawBar(context, x, y, width, height, ratio, fill, label, valueText) {
  const value=Math.max(0,Math.min(1,ratio));
  context.fillStyle = "#f8fafc";
  context.font = "bold 13px Trebuchet MS, sans-serif";
  context.textAlign = "left";
  context.fillText(label, x, y);
  context.textAlign = "right";
  context.fillText(valueText, x + width, y);
  const barY=y+6;
  context.fillStyle="#514263";context.fillRect(x-1,barY-1,width+2,height+2);
  context.fillStyle="#171323";context.fillRect(x,barY,width,height);
  context.fillStyle=fill;context.fillRect(x,barY,width*value,height);
  context.fillStyle="rgba(255,255,255,.25)";context.fillRect(x,barY,width*value,2);
  context.fillStyle="#100d19";
  for(let i=1;i<5;i++)context.fillRect(x+width*i/5,barY,1,height);
}

function drawHud(context, player, waveNumber, score, highScore, cooldowns) {
  context.save();
  context.fillStyle = "rgba(10, 8, 20, 0.82)";
  context.fillRect(8, 8, 218, activeAwakening(player) ? 218 : 180);
  context.fillRect(GAME_WIDTH - 150, 8, 142, 88);
  context.fillStyle = "#a78bfa";
  context.fillRect(8, 8, 3, activeAwakening(player) ? 218 : 180);
  drawBar(
    context,
    18,
    22,
    196,
    12,
    player.health / player.maxHealth,
    player.health/player.maxHealth<.3?"#fb7185":"#ef4444",
    "Vitality",
    `${Math.ceil(player.health)}/${player.maxHealth}`
  );
  drawBar(
    context,
    18,
    62,
    196,
    10,
    player.energy / player.maxEnergy,
    "#22d3ee",
    "Spirit",
    `${Math.floor(player.energy)}/${player.maxEnergy}`
  );
  drawBar(
    context,
    18,
    100,
    196,
    8,
    player.experience / player.xpToNext,
    "#a78bfa",
    `Level ${player.level}`,
    `${player.experience}/${player.xpToNext}`
  );

  context.textAlign = "left";
  context.fillStyle = "#e2e8f0";
  context.font = "13px Trebuchet MS, sans-serif";
  const path = activeAwakening(player);
  if (path) {
    const a = player.awakening;
    context.fillStyle = path.color;
    context.fillText(path.name + " · " + ["Sealed","Awakened","Ultimate"][a.form], 18, 134, 196);
    context.fillStyle = "#cbd5e1";
    context.fillText(a.form ? Math.ceil(a.remaining) + "s · E cancel" :
      a.cooldown > 0 ? "Recovery " + Math.ceil(a.cooldown) + "s" : "E · awaken at Lv 3", 18, 152);
    context.fillText("R · ultimate  /  G · parry", 18, 174);
    context.fillStyle=a.chargeCooldown>0?"#94a3b8":path.color;
    context.fillText(a.chargeCooldown>0?"Charge "+a.chargeCooldown.toFixed(1)+"s":"Charge ready",18,194);
    context.fillStyle=a.stepCooldown>0?"#94a3b8":"#67e8f9";
    context.fillText(a.stepCooldown>0?"Step "+a.stepCooldown.toFixed(1)+"s":"Shift · step ready",18,214);
    context.fillStyle="#352a49";context.fillRect(18,220,196,3);
    context.fillStyle=path.color;
    const progress=a.form?Math.min(1,a.remaining/(a.form===2?AWAKENING_RULES.ultimateTime:AWAKENING_RULES.awakenTime)):a.cooldown>0?1-a.cooldown/AWAKENING_RULES.cooldown:Math.min(1,player.level/3);
    context.fillRect(18,220,196*Math.max(0,progress),3);
  } else if (player.canTransform()) {
    context.fillText(player.bladeStage, 18, 134);
    context.fillStyle = "#22d3ee";
    context.fillText("E  Bind the next blade", 18, 152);
  } else {
    context.fillText(player.bladeStage, 18, 134);
    const current = BLADE_ORDER.indexOf(player.bladeStage);
    const unlockLevels = [3, 6, 8];
    if (current < unlockLevels.length) {
      context.fillStyle = "#cbd5e1";
      context.fillText(`${BLADE_ORDER[current + 1]} at level ${unlockLevels[current]}`, 18, 152);
    }
  }

  if (player.element && !path) {
    context.fillStyle = player.swordColor;
    context.fillText("B  " + player.element + " branch", 18, 174);
  }

  context.textAlign = "right";
  context.fillStyle = "#e2e8f0";
  context.font = "14px Trebuchet MS, sans-serif";
  const waveLabel = game.worldRun?.kind==="war" ? "Sector "+waveNumber+"/"+(game.worldRun.endgame?WAR_ENDGAMES[game.worldRun.endgame.type].stages:3) : game.runType === "dungeon" ? `Room ${waveNumber}` : game.runType === "endless" ? `Wave ${waveNumber}` : `Wave ${waveNumber}/${game.runType === "adventure" ? 15 : 7}`;
  context.fillText(waveLabel, GAME_WIDTH - 18, 30);
  context.fillText(`Score ${score}`, GAME_WIDTH - 18, 50);
  context.fillText(`Best ${highScore}`, GAME_WIDTH - 18, 68);
  if (cooldowns && cooldowns.combo >= 3) {
    context.fillStyle = "#67e8f9";
    context.fillText(`${cooldowns.combo} combo`, GAME_WIDTH - 18, 88);
    context.fillStyle = "#e2e8f0";
  }

  context.textAlign = "left";
  context.font = "12px Trebuchet MS, sans-serif";
  const dashReady = player.dashCooldown <= 0;
  context.fillStyle = dashReady ? "#c4b5fd" : "#64748b";
  context.fillText(
    dashReady ? "Space  Dash ready" : `Dash ${player.dashCooldown.toFixed(1)}s`,
    18,
    GAME_HEIGHT - 28
  );
  context.fillStyle = player.energy >= player.blastCost ? "#67e8f9" : "#64748b";
  context.fillText(`Q  Blast  ${player.blastCost} spirit`, 18, GAME_HEIGHT - 12);

  context.textAlign = "right";
  context.fillStyle = "#64748b";
  context.fillText(inputMethod === "controller" ? "A swing   B dash   Start pause" : "WASD move   Click swing   P pause",
    GAME_WIDTH - 18, GAME_HEIGHT - 12);

  if (cooldowns && cooldowns.bossHealth) {
    const width = 280;
    const x = (GAME_WIDTH - width) / 2;
    drawBar(
      context,
      x,
      18,
      width,
      10,
      cooldowns.bossHealth.current / cooldowns.bossHealth.max,
      "#e879f9",
      cooldowns.bossHealth.name || "Soul Warden",
      `Phase ${cooldowns.bossHealth.phase}`
    );
  }
  context.restore();
}

function drawOverlay(context, title, lines, accent) {
  context.save();
  context.fillStyle = "rgba(7, 6, 14, 0.62)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  context.textAlign = "center";
  context.fillStyle = accent;
  context.font = "42px Trebuchet MS, sans-serif";
  context.fillText(title, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 36);
  context.fillStyle = "#e2e8f0";
  context.font = "16px Trebuchet MS, sans-serif";
  lines.forEach((line, index) => {
    context.fillText(line, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 8 + index * 24);
  });
  context.restore();
}

function drawTitleScreen(context, highScore, challenge, achievements, runType = "classic", profile, hasDungeonSave = false) {
  const width=GAME_WIDTH,height=GAME_HEIGHT;
  context.save();context.fillStyle="rgba(7,6,14,.88)";context.fillRect(0,0,width,height);
  context.textAlign="center";context.fillStyle="#67e8f9";context.font="bold 13px Trebuchet MS, sans-serif";
  context.fillText("SPIRIT COMBAT  /  SURVIVAL",width/2,102);
  context.fillStyle="#e9d5ff";context.font="bold 62px Trebuchet MS, sans-serif";
  if(!settings.reducedMotion){context.shadowColor="#a78bfa";context.shadowBlur=14;}
  context.fillText("SOULBOUND",width/2,170);context.shadowBlur=0;
  context.fillStyle="#c4b5fd";context.font="17px Trebuchet MS, sans-serif";
  context.fillText("The Shattered Realms",width/2,202);
  context.fillStyle="#514166";context.fillRect(350,226,260,1);
  context.fillStyle="#67e8f9";context.font="bold 19px Trebuchet MS, sans-serif";
  context.fillText("Enter or click to begin",width/2,270);
  context.fillStyle="#cbd5e1";context.font="15px Trebuchet MS, sans-serif";
  context.fillText(inputMethod==="controller"?"Left stick move · Right stick aim · A swing · B dash":"WASD move · Click swing · Hold right charge · Space dash",width/2,314);
  context.fillText(inputMethod==="controller"?"X blast · Y transform · RB ultimate":"Q blast · E transform · R ultimate · G parry · O settings",width/2,338);
  context.fillStyle="#a78bfa";context.fillText("Best "+highScore+" · "+runType.toUpperCase(),width/2,383);
  context.fillStyle="#cbd5e1";context.fillText(MODE_DESCRIPTIONS[runType]||"",width/2,410,800);
  context.fillStyle="#67e8f9";context.fillText("1 Classic · 2 Adventure · 3 Endless · 4 Dungeon · ; Spirit War",width/2,454);
  context.fillStyle="#b8a8cf";context.fillText("F1 Tutorial · F4 Spiritual Armory · 0 Combat Lab",width/2,480);
  context.fillStyle="#94a3b8";context.font="13px Trebuchet MS, sans-serif";
  context.fillText("Choose a mode or tool in the menu below",width/2,509);context.restore();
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
    won ? "#67e8f9" : "#fb7185"
  );
}

function drawWaveBanner(context, text, alpha) {
  if (alpha <= 0) return;
  context.save();
  context.globalAlpha = Math.min(1, alpha * 2);
  context.textAlign = "center";
  context.fillStyle = "rgba(10, 8, 20, 0.82)";
  context.fillRect(GAME_WIDTH / 2 - 180, 116, 360, 46);
  context.fillStyle = "#67e8f9";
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
  context.fillStyle = "rgba(10, 8, 20, 0.88)";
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
  context.fillText(label, GAME_WIDTH / 2, GAME_HEIGHT - 14);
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
    context.fillStyle = "rgba(10, 8, 20, 0.96)";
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
  ], item.color || "#c4b5fd");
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
