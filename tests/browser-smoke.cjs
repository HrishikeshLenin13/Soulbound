const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const test = `<script>
const failures = [];
window.addEventListener("error", event => failures.push(event.message));
window.addEventListener("DOMContentLoaded", () => {
  function check(condition, message) { if (!condition) throw Error(message); }
  try {
    function key(value) { window.dispatchEvent(new KeyboardEvent("keydown", {key: value})); }
    key("Enter");
    check(game.mode === "playing", "start");
    const x = game.player.x;
    keys.d = true;
    for (let i = 0; i < 20; i++) updatePlaying(1 / 60);
    keys.d = false;
    check(game.player.x > x, "movement");
    key(" ");
    check(game.player.dashTimer > 0, "dash");
    key("p");
    check(game.mode === "paused", "pause");
    key("o");
    check(game.mode === "settings", "settings");
    key("ArrowRight");
    key("o");
    key("p");
    check(game.mode === "playing", "resume");
    game.player.energy = 100;
    key("q");
    check(game.projectiles.length > 0, "blast");
    key("r");
    check(game.player.energy < 80, "ultimate");
    const enemy = game.enemies[0];
    enemy.x = game.player.x + 25;
    enemy.y = game.player.y;
    enemy.spawnDelay = 0;
    const swing = swordAttack(game.player, enemy.x, enemy.y);
    swing.progress = 0.5;
    check(checkSwordHit(swing, enemy, game.player), "sword collision");
    resolveHit(swing, enemy, game.player, worldState());
    check(enemy.health < enemy.maxHealth, "damage");
    game.player.gainExperience(36);
    updatePlaying(1 / 60);
    check(game.mode === "upgrade", "upgrade prompt");
    key("1");
    check(game.mode === "playing", "upgrade choice");
    const forms = new Set();
    for (let wave = 1; wave <= 7; wave++) {
      beginWave(wave);
      check(game.enemies.length > 0, "wave " + wave);
      if (game.bossActive) {
        const boss = game.enemies[0];
        forms.add(boss.name);
        boss.spawnDelay = 0;
        boss.health = boss.maxHealth * 0.2;
        boss.update(1 / 60, game.player, worldState());
        check(boss.phase === 3, "boss phase");
      }
    }
    check(forms.size === 3, "boss forms");
    game.enemies = [];
    game.bannerTime = 0;
    game.intermission = 0;
    updatePlaying(1 / 60);
    check(game.mode === "victory", "victory");
    key("r");
    check(game.mode === "playing", "restart");
    game.player.health = 0;
    updatePlaying(1 / 60);
    check(game.mode === "gameover", "death");
    check(failures.length === 0, failures.join(","));
    document.body.dataset.test = "passed";
  } catch (error) { document.body.dataset.test = "failed: " + error.message; }
});
</script>`;
const server = http.createServer((req, res) => {
  const file = req.url.split("?")[0];
  if (file === "/favicon.ico") return res.writeHead(204).end();
  const name = file === "/" ? "index.html" : file.slice(1);
  const types = {html: "text/html", js: "text/javascript", css: "text/css"};
  try {
    let content = fs.readFileSync(path.join(root, name), "utf8");
    if (name === "index.html") content = content.replace("</head>", test + "</head>");
    res.writeHead(200, {"Content-Type": types[name.split(".").pop()] || "text/plain"}).end(content);
  } catch { res.writeHead(404).end(); }
});
server.listen(0, "127.0.0.1", async () => {
  const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "soulbound-test-"));
  try {
    const {stdout} = await promisify(execFile)(process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
      "--headless", "--no-sandbox", "--disable-gpu", "--no-first-run", "--user-data-dir=" + profile,
      "--dump-dom", "http://127.0.0.1:" + server.address().port + "/"
    ], {timeout: 20000});
    const result = stdout.match(/data-test="([^"]*)"/);
    assert.equal(result?.[1], "passed");
    console.log("Browser gameplay smoke checks passed.");
  } catch (error) { console.error(error.message); process.exitCode = 1; }
  finally { server.close(); fs.rmSync(profile, {recursive: true, force: true}); }
});
