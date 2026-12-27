function drawBar(context, x, y, width, height, ratio, fill, label, valueText) {
  context.fillStyle = "#f8fafc";
  context.font = "12px Trebuchet MS, sans-serif";
  context.textAlign = "left";
  context.fillText(label, x, y);
  context.textAlign = "right";
  context.fillText(valueText, x + width, y);

  const barY = y + 6;
  context.fillStyle = "rgba(15, 12, 28, 0.72)";
  context.fillRect(x - 2, barY - 2, width + 4, height + 4);
  context.fillStyle = "#1f1a2e";
  context.fillRect(x, barY, width, height);
  context.fillStyle = fill;
  context.fillRect(x, barY, width * Math.max(0, Math.min(1, ratio)), height);
}

function drawHud(context, player, waveNumber, score, highScore, cooldowns) {
  drawBar(
    context,
    18,
    22,
    196,
    12,
    player.health / player.maxHealth,
    "#ef4444",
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
  context.fillText(player.bladeStage, 18, 134);

  if (player.canTransform()) {
    context.fillStyle = "#22d3ee";
    context.fillText("E  Bind the next blade", 18, 152);
  } else if (player.unlockedBladeIndex === 0) {
    context.fillStyle = "#94a3b8";
    context.fillText("Awakened Blade at level 3", 18, 152);
  } else if (player.unlockedBladeIndex === 1 && player.bladeStage !== "Ascended Blade") {
    context.fillStyle = "#94a3b8";
    context.fillText("Ascended Blade at level 6", 18, 152);
  }

  context.textAlign = "right";
  context.fillStyle = "#e2e8f0";
  context.font = "14px Trebuchet MS, sans-serif";
  const waveLabel = waveNumber > 5 ? "The Soul Warden" : `Wave ${waveNumber}/5`;
  context.fillText(waveLabel, context.canvas.width - 18, 30);
  context.fillText(`Score ${score}`, context.canvas.width - 18, 50);
  context.fillText(`Best ${highScore}`, context.canvas.width - 18, 68);
  if (cooldowns && cooldowns.combo >= 3) {
    context.fillStyle = "#67e8f9";
    context.fillText(`${cooldowns.combo} combo`, context.canvas.width - 18, 88);
    context.fillStyle = "#e2e8f0";
  }

  context.textAlign = "left";
  context.font = "12px Trebuchet MS, sans-serif";
  const dashReady = player.dashCooldown <= 0;
  context.fillStyle = dashReady ? "#c4b5fd" : "#64748b";
  context.fillText(
    dashReady ? "Space  Dash ready" : `Dash ${player.dashCooldown.toFixed(1)}s`,
    18,
    context.canvas.height - 28
  );
  context.fillStyle = player.energy >= player.blastCost ? "#67e8f9" : "#64748b";
  context.fillText(`Q  Blast  ${player.blastCost} spirit`, 18, context.canvas.height - 12);

  context.textAlign = "right";
  context.fillStyle = "#64748b";
  context.fillText("WASD move   Click swing   P pause", context.canvas.width - 18, context.canvas.height - 12);

  if (cooldowns && cooldowns.bossHealth) {
    const width = 280;
    const x = (context.canvas.width - width) / 2;
    drawBar(
      context,
      x,
      18,
      width,
      10,
      cooldowns.bossHealth.current / cooldowns.bossHealth.max,
      "#e879f9",
      "Soul Warden",
      `Phase ${cooldowns.bossHealth.phase}`
    );
  }
}

function drawOverlay(context, title, lines, accent) {
  context.save();
  context.fillStyle = "rgba(7, 6, 14, 0.62)";
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.textAlign = "center";
  context.fillStyle = accent;
  context.font = "42px Trebuchet MS, sans-serif";
  context.fillText(title, context.canvas.width / 2, context.canvas.height / 2 - 36);
  context.fillStyle = "#e2e8f0";
  context.font = "16px Trebuchet MS, sans-serif";
  lines.forEach((line, index) => {
    context.fillText(line, context.canvas.width / 2, context.canvas.height / 2 + 8 + index * 24);
  });
  context.restore();
}

function drawTitleScreen(context, highScore) {
  drawOverlay(
    context,
    "SOULBOUND",
    [
      "A dormant blade. A hungry arena.",
      "Click or press Enter to begin the binding.",
      `Best score  ${highScore}`,
      "WASD  ·  Click  ·  Space dash  ·  Q blast  ·  E transform",
    ],
    "#c4b5fd"
  );
}

function drawPauseScreen(context) {
  drawOverlay(context, "Paused", ["Press P or Escape to return to the fight."], "#f8fafc");
}

function drawEndScreen(context, score, highScore, won) {
  drawOverlay(
    context,
    won ? "The blade remembers" : "The binding broke",
    [
      won ? "The Soul Warden falls. You endured." : "The arena claims another spirit.",
      `Score ${score}   ·   Best ${highScore}`,
      "Press R or click to bind again.",
    ],
    won ? "#67e8f9" : "#fb7185"
  );
}

function drawWaveBanner(context, text, alpha) {
  if (alpha <= 0) return;
  context.save();
  context.globalAlpha = Math.min(1, alpha);
  context.textAlign = "center";
  context.fillStyle = "#f8fafc";
  context.font = "28px Trebuchet MS, sans-serif";
  context.fillText(text, context.canvas.width / 2, 150);
  context.restore();
}
