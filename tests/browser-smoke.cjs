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
window.addEventListener("DOMContentLoaded", async () => {
  function check(condition, message) { if (!condition) throw Error(message); }
  try {
    function key(value) { window.dispatchEvent(new KeyboardEvent("keydown", {key: value})); }
    key("F2");
    const performancePanel = document.getElementById("performance-panel");
    check(performancePanel && !performancePanel.hidden, "F2 performance open");
    check(!!performancePanel.querySelector("polyline"), "performance graph");
    key("F2");
    check(performancePanel.hidden, "F2 performance close");
    check(document.querySelector(".game-header h1").textContent === "SOULBOUND", "game header");
    syncMenuControls();
    const menu = document.getElementById("menu-controls");
    const firstButton = menu.querySelector("button");
    check(firstButton && firstButton.textContent === "Classic", "accessible menu buttons");
    // Load real PNGs and exercise their pivots at two backing resolutions.
    for (const weapon of ["crimson-sovereign","celestial-verdict"]) {
      for (let form=0;form<3;form++) {
        const spec=weaponArtSpec(weapon,form);
        weaponImage(spec);
        const entry=weaponImageCache.get(spec.src);
        await entry.image.decode();
        if(!entry.ready)await new Promise((resolve,reject)=>{
          entry.image.addEventListener("load",resolve,{once:true});
          entry.image.addEventListener("error",reject,{once:true});
        });
        for (const scale of [1,2]) for (let turn=0;turn<4;turn++) {
          const sample=document.createElement("canvas");sample.width=sample.height=200*scale;
          const c=sample.getContext("2d");c.scale(scale,scale);c.translate(100,100);c.rotate(turn*Math.PI/2);
          check(drawWeaponArt(c,weapon,form),"loaded art");
          const pixels=c.getImageData(0,0,sample.width,sample.height).data;
          let count=0,forward=false;
          for(let y=0;y<sample.height;y++)for(let x=0;x<sample.width;x++){
            if(!pixels[(y*sample.width+x)*4+3])continue;
            count++;const dx=x/scale-100,dy=y/scale-100;
            if([dx,dy,-dx,-dy][turn]>25)forward=true;
          }
          check(count>0&&forward,"sprite direction "+weapon+" "+turn);
        }
      }
    }
    menu.querySelector('[data-action="F4"]').click();
    const armory=document.getElementById("weapon-collection");
    check(!armory.hidden&&armory.querySelectorAll(".weapon-card").length===6,"armory open");
    armory.querySelector('[data-form="2"]').click();
    const compare=document.getElementById("compare-second");
    compare.value="celestial-verdict";compare.dispatchEvent(new Event("change"));
    check(document.querySelectorAll(".comparison-row").length===4,"comparison");
    [...armory.querySelectorAll(".weapon-card button")].find(b=>b.textContent.includes("Crimson")).click();
    check(armory.hidden&&game.mastery.selected==="crimson-sovereign","equip");
    selectAwakening(null);
    firstButton.focus();
    check(document.activeElement === firstButton, "menu focus");
    firstButton.click();
    canvas.focus();
    check(canvas.width === Math.round(GAME_WIDTH * Math.max(1,Math.min(2,window.devicePixelRatio || 1))), "backing resolution");
    const originalWidth = canvas.style.width;
    for (const width of [240, 480, 900]) {
      canvas.style.width = width + "px";
      const rect = canvas.getBoundingClientRect();
      updateMousePosition({clientX: rect.left + rect.width / 4, clientY: rect.top + rect.height / 2});
      check(Math.abs(mouse.x - GAME_WIDTH / 4) < 0.01 && Math.abs(mouse.y - GAME_HEIGHT / 2) < 0.01, "pointer mapping " + width);
    }
    canvas.style.width = originalWidth;
    key("Enter");
    check(game.mode === "playing", "start");
    key("F2"); check(!performancePanel.hidden, "performance during play");
    key("F2"); check(performancePanel.hidden, "performance close during play");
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
    // Play a complete run through the real input handlers and wave transitions.
    let randomState = 7;
    Math.random = () => {
      randomState = (1664525 * randomState + 1013904223) >>> 0;
      return randomState / 4294967296;
    };
    settings.volume = 0;
    function playBrowserRun(modeKey, bossCount) {
      key("t");
      key(modeKey);
      key("Enter");
    const seenBosses = new Set();
    let steps = 0;
    let lastAction = 0;
    while (steps < 72000 && !["victory", "gameover"].includes(game.mode)) {
      if (game.runType === "endless" && game.wave >= 6) break;
      if (game.mode === "upgrade") { key("1"); continue; }
      const player = game.player;
      const nearest = game.enemies.filter(e => e.alive).sort((a, b) =>
        Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
      if (nearest) {
        if (nearest.type === "boss") seenBosses.add(nearest.name);
        const angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
        const distance = Math.hypot(nearest.x - player.x, nearest.y - player.y);
        const rect = canvas.getBoundingClientRect();
        canvas.dispatchEvent(new MouseEvent("mousemove", {
          clientX: rect.left + nearest.x * rect.width / GAME_WIDTH,
          clientY: rect.top + nearest.y * rect.height / GAME_HEIGHT
        }));
        const radial = distance > player.swordRange * 0.75 ? 1 : distance < 28 ? -1 : 0;
        const dx = Math.cos(angle) * radial - Math.sin(angle) * 0.65;
        const dy = Math.sin(angle) * radial + Math.cos(angle) * 0.65;
        for (const k of ["w", "a", "s", "d"]) window.dispatchEvent(new KeyboardEvent("keyup", {key: k}));
        if (dx > 0.3) key("d");
        if (dx < -0.3) key("a");
        if (dy > 0.3) key("s");
        if (dy < -0.3) key("w");
        if (!mouse.down) {
          canvas.dispatchEvent(new MouseEvent("mousedown", {
            button: 0,
            clientX: rect.left + nearest.x * rect.width / GAME_WIDTH,
            clientY: rect.top + nearest.y * rect.height / GAME_HEIGHT
          }));
        }
        if (steps - lastAction > 96) {
          if (player.energy >= 80) key("r");
          else if (distance > player.swordRange) key("q");
          if (player.health < player.maxHealth * 0.5 && distance < 50) key(" ");
          lastAction = steps;
        }
        if (player.canTransform()) key("e");
      } else if (mouse.down) {
        window.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
      }
      updatePlaying(1 / 120);
      steps++;
    }
    check(game.runType === "endless" ? game.wave >= 6 : game.mode === "victory", "full run: " + game.mode + " wave " + game.wave);
    check(seenBosses.size === bossCount, "all bosses encountered");
    check(game.highScore > 0, "high score saved");
    check(Number(localStorage.getItem(scoreKey())) === game.highScore, "high score persisted");
    }
    key("t"); key("j"); check(game.mode==="world-map","world map");
    key("y"); drawScene(); key("Escape"); key("Enter");
    check(game.mode==="world-story","world briefing"); key("ArrowDown"); key("Enter");
    check(game.runType==="world" && game.mode==="playing","world start");
    key("p"); key("p"); drawScene(); endRun(false); key("r");
    check(game.mode==="playing" && game.worldRun.choice===1,"world retry");
    endRun(false); key("t"); key("u"); drawScene(); key("Enter");
    check(game.worldRun.kind==="tournament","tournament start");
    endRun(false); key("t"); game.worldProgress.rivalWins[1]=1; key("k"); key("ArrowDown"); key("Enter");
    check(game.worldRun.kind==="practice","rival practice"); drawScene(); endRun(false); key("t");
    key("6");drawScene();key("ArrowRight");key("Enter");
    check(game.expedition?.algorithm==="loops","expedition start");
    key("i");key("c");drawScene();key("Escape");key("Escape");endRun(false);key("t");
    key("8");drawScene();key("Enter");
    check(game.enemies[0] instanceof RaidBoss,"raid start");drawScene();endRun(false);key("t");
    // Drive the entire eight-boss rush through keyboard and mouse events.
    key("9");key("ArrowDown");key("Enter");
    const rushBosses=new Set();
    for(let step=0;step<72000&&!["victory","gameover"].includes(game.mode);step++){
      if(game.mode==="upgrade"){key("1");continue;}
      const p=game.player,e=game.enemies.find(x=>x.alive);
      if(e){
        rushBosses.add(e.index);
        const rect=canvas.getBoundingClientRect();
        const pos={clientX:rect.left+e.x*rect.width/GAME_WIDTH,clientY:rect.top+e.y*rect.height/GAME_HEIGHT};
        canvas.dispatchEvent(new MouseEvent("mousemove",pos));
        if(!mouse.down)canvas.dispatchEvent(new MouseEvent("mousedown",{button:0,...pos}));
        const a=Math.atan2(e.y-p.y,e.x-p.x),d=Math.hypot(e.x-p.x,e.y-p.y);
        const radial=d>p.swordRange*.75?1:d<28?-1:0;
        const dx=Math.cos(a)*radial-Math.sin(a)*.65,dy=Math.sin(a)*radial+Math.cos(a)*.65;
        for(const k of ["w","a","s","d"])window.dispatchEvent(new KeyboardEvent("keyup",{key:k}));
        if(dx>.3)key("d");if(dx<-.3)key("a");if(dy>.3)key("s");if(dy<-.3)key("w");
        if(step%96===0){if(p.energy>=80)key("r");else if(d>p.swordRange)key("q");}
        if(p.canTransform())key("e");
      }else if(mouse.down)window.dispatchEvent(new MouseEvent("mouseup",{button:0}));
      updatePlaying(1/120);
    }
    check(game.mode==="victory"&&rushBosses.size===8,"complete boss rush "+game.mode+" "+rushBosses.size);
    key("t");
    // Exercise the native keyboard path and Canvas rendering for every trial.
    for (let i=0;i<6;i++) {
      key("t"); key("w");
      for(let j=0;j<=i;j++)key("ArrowDown");
      key("Enter");
      check(game.mastery.selected===AWAKENING_PATHS[i].id,"weapon selection "+i);
      key("l");
      for(let j=0;j<i;j++)key("ArrowDown");
      key("ArrowRight"); key("Enter");
      check(game.runType==="trial" && game.trial.id===AWAKENING_PATHS[i].id,"trial start "+i);
      game.player.level=6;game.player.energy=100;
      key("e");key("r");check(game.player.awakening.form===2,"ultimate "+i);
      key("p");check(game.mode==="paused","trial pause");key("p");
      drawScene();
      endRun(false);key("r");check(game.runType==="trial" && !game.trial.finished,"trial retry");
      endRun(false);key("t");
    }
    key("x");key("ArrowRight");drawScene();key("Escape");
    playBrowserRun("1", 3);
    playBrowserRun("2", 6);
    playBrowserRun("3", 1);
    check(failures.length === 0, failures.join(","));
    const bounds = canvas.getBoundingClientRect();
    check(bounds.width <= window.innerWidth && bounds.height <= window.innerHeight, "viewport fit");
    check(Math.abs(bounds.width / bounds.height - 16 / 9) < 0.02, "canvas aspect ratio");
    const dungeon = playDungeonBrowserRun();
    check(dungeon.rooms > 2 && dungeon.score > 0, "dungeon completion");
    for (let seed = 0; seed < 4; seed++) {
      game.runType = "dungeon"; resetRun(seed);
      enterDungeonRoom(game.dungeon.final, null);
      drawScene(); // Exercise each boss introduction and its Canvas sigil.
    }
    game.runType = "classic";
    resetRun();
    beginWave(6);
    const start = performance.now();
    for (let frame = 0; frame < 60; frame++) drawScene();
    document.body.dataset.renderMs = ((performance.now() - start) / 60).toFixed(2);
    document.body.dataset.test = "passed";
  } catch (error) { document.body.dataset.test = "failed: " + error.stack; }
});
</script>`;
const server = http.createServer((req, res) => {
  const file = req.url.split("?")[0];
  if (file === "/favicon.ico") return res.writeHead(204).end();
  const name = file === "/" ? "index.html" : file.slice(1);
  const types = {html: "text/html", js: "text/javascript", css: "text/css", png:"image/png"};
  try {
    let content = fs.readFileSync(path.join(root, name));
    if (name === "index.html") content = content.toString().replace("</head>", '<script src="/tests/dungeon-browser-bot.js" defer></script>' + test + "</head>");
    res.writeHead(200, {"Content-Type": types[name.split(".").pop()] || "text/plain"}).end(content);
  } catch { res.writeHead(404).end(); }
});
server.listen(0, "127.0.0.1", async () => {
  const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "soulbound-test-"));
  try {
    for (const size of ["1280,800", "640,480", "1280,800@2x"]) {
      const {stdout} = await promisify(execFile)(process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
        "--headless", "--virtual-time-budget=20000", "--no-sandbox", "--disable-gpu", "--no-first-run", "--user-data-dir=" + profile,
        "--window-size=" + size.split("@")[0], ...(size.includes("@") ? ["--force-device-scale-factor=2"] : []), "--dump-dom", "http://127.0.0.1:" + server.address().port + "/"
      ], {timeout: 90000});
      const result = stdout.match(/data-test="([^"]*)"/);
      assert.equal(result?.[1], "passed");
      const renderMs = stdout.match(/data-render-ms="([^"]*)"/)?.[1];
      console.log("Chrome " + size + ": full run passed, mean synchronous draw " + renderMs + " ms.");
    }
  } catch (error) { console.error(error.message); process.exitCode = 1; }
  finally { server.close(); fs.rmSync(profile, {recursive: true, force: true}); }
});
