// Optional WebDriver smoke runner. No package installation is needed.
// Set CHROMEDRIVER, GECKODRIVER or SAFARIDRIVER to override executable paths.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const engines = {
  chromium: {driver: process.env.CHROMEDRIVER || "chromedriver", name: "chrome",
    caps: {"goog:chromeOptions": {args: ["--headless=new", "--no-sandbox"]}}},
  firefox: {driver: process.env.GECKODRIVER || "geckodriver", name: "firefox",
    caps: {"moz:firefoxOptions": {args: ["-headless"]}}},
  webkit: {driver: process.env.SAFARIDRIVER || "safaridriver", name: "safari", caps: {}},
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function listen(server) {
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
}
async function freePort() {
  const server = http.createServer();
  const port = await listen(server);
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function request(port, method, route, body) {
  const response = await fetch("http://127.0.0.1:" + port + route, {
    method, headers: {"Content-Type": "application/json"},
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.value?.message || response.statusText);
  return result.value;
}
async function runEngine(name, url) {
  const engine = engines[name];
  const port = await freePort();
  const driver = spawn(engine.driver, ["--port", String(port)], {stdio: "ignore"});
  let launchError = null, session = null;
  driver.on("error", error => { launchError = error; });
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      if (launchError || driver.exitCode !== null) break;
      try { await request(port, "GET", "/status"); ready = true; break; } catch {}
      await sleep(100);
    }
    if (!ready) return {status: "unavailable", reason: launchError?.code || "driver did not start"};
    try {
      session = (await request(port, "POST", "/session", {
        capabilities: {alwaysMatch: {browserName: engine.name, ...engine.caps}},
      })).sessionId;
    } catch (error) {
      return {status: "unavailable", reason: error.message.split("\n")[0].slice(0, 180)};
    }
    const base = "/session/" + session;
    await request(port, "POST", base + "/url", {url});
    // Firefox WebDriver executes in a sandbox. Run the check in the page realm
    // so top-level script bindings are visible in every engine.
    const pageCheck = `(() => {
      try {
        if (typeof game === "undefined") throw Error("boot: " + JSON.stringify(window.bootErrors));
        const failures = [];
        window.addEventListener("error", e => failures.push(e.message));
        syncMenuControls();
        const button = document.querySelector("#menu-controls button");
        if (!button) throw Error("missing menu");
        const key = value => window.dispatchEvent(new KeyboardEvent("keydown", {key:value}));
        const armory=document.getElementById("weapon-collection");
        document.querySelector('[data-action="F4"]').click();
        if(armory.hidden||armory.querySelectorAll(".weapon-card").length!==6)throw Error("armory");
        armory.querySelector('[data-form="1"]').click();
        document.getElementById("compare-second").value="celestial-verdict";
        document.getElementById("compare-second").dispatchEvent(new Event("change"));
        if(armory.querySelectorAll(".comparison-row").length!==4)throw Error("comparison");
        armory.querySelector(".weapon-card button").click();
        if(!armory.hidden||game.mastery.selected!=="crimson-sovereign")throw Error("equip");
        selectAwakening(null);
        key(";");if(game.mode!=="spirit-war")throw Error("war board");
        for(const [shortcut,mode] of [["a","spirit-atlas"],["d","spirit-diplomacy"],["b","spirit-story"],["i","spirit-gear"],["t","spirit-mastery"],["g","spirit-endgame"],["h","spirit-profile"],["s","spirit-save"]]){
          key(shortcut);if(game.mode!==mode)throw Error("war menu "+mode);key("Escape");
        }
        key("v");if(game.worldRun?.kind!=="war"||!game.worldRun.battlefield)throw Error("war deployment");
        key("p");key("t");
        key("F1");if(!game.tutorial||game.runType!=="training")throw Error("tutorial");
        key("F1");if(game.mode!=="controls")throw Error("controls");
        key("Escape");key("Escape");syncMenuControls();
        button.click();
        window.dispatchEvent(new KeyboardEvent("keydown", {key: "Enter"}));
        if (game.mode !== "playing") throw Error("start");
        window.dispatchEvent(new KeyboardEvent("keydown", {key: "p"}));
        if (game.mode !== "paused") throw Error("pause");
        key("t");
        for (let i=0;i<6;i++) {
          key("l");
          for (let j=0;j<i;j++) key("ArrowDown");
          key("Enter");
          if (game.runType !== "trial" || game.trial.id !== AWAKENING_PATHS[i].id) throw Error("trial " + i);
          key("e"); key("r");
          if (game.player.awakening.form !== 2) throw Error("trial transformation");
          drawScene(); key("p"); key("p"); endRun(false); key("r");
          if (game.mode !== "playing") throw Error("trial retry");
          endRun(false); key("t");
        }
        key("0"); key("ArrowDown"); key("ArrowRight"); key("Enter");
        if (game.runType !== "training" || game.enemies.length !== 4) throw Error("lab setup");
        key("j"); key("k"); key("l");
        if (!game.training.lab.hitboxes || !game.training.lab.decisions || !game.training.lab.timing) throw Error("lab overlays");
        key("2"); key("h");
        if (!game.training.lab || game.enemies.length !== 4) throw Error("lab reset");
        drawScene(); key("p"); key("t");
        document.documentElement.dataset.check = JSON.stringify({ok: !failures.length, failures});
      } catch (error) {
        document.documentElement.dataset.check = JSON.stringify({ok: false, reason: error.message});
      }
    })()`;
    const result = await request(port, "POST", base + "/execute/sync", {args: [pageCheck], script: `
      const script = document.createElement("script");
      script.textContent = arguments[0];
      document.documentElement.appendChild(script);
      script.remove();
      return JSON.parse(document.documentElement.dataset.check);
    `});
    if (!result.ok) throw Error(JSON.stringify(result));
    // Exercise native focus and activation with real WebDriver keyboard input.
    await request(port, "POST", base + "/url", {url});
    await request(port, "POST", base + "/execute/sync", {args: [], script: `return document.readyState`});
    const waitFor = async script => {
      for (let i = 0; i < 40; i++) {
        if (await request(port, "POST", base + "/execute/sync", {args: [], script})) return true;
        await sleep(50);
      }
      return false;
    };
    const key = async value => request(port, "POST", base + "/actions", {actions: [{
      type: "key", id: "keyboard", actions: [{type: "keyDown", value}, {type: "keyUp", value}]
    }]});
    await key("\uE004");
    const focused = await request(port, "POST", base + "/execute/sync", {
      args: [], script: "return document.activeElement.textContent"
    });
    if (focused !== "Classic") throw Error("Keyboard focus did not reach Classic: " + focused.slice(0, 40));
    const startIndex = await request(port, "POST", base + "/execute/sync", {args: [],
      script: "return [...document.querySelectorAll('#menu-controls button')].findIndex(b => b.textContent.startsWith('Start '))"});
    for (let i = 0; i < startIndex; i++) await key("\uE004");
    await key("\uE007");
    const hidden = await waitFor("return document.getElementById('menu-controls').hidden");
    if (!hidden) throw Error("Keyboard activation did not start play");
    await request(port, "POST", base + "/url", {url});
    if (!await waitFor("return !!document.querySelector('#menu-controls button')")) throw Error("Title menu did not load");
    await key("\uE004");
    const settingsIndex = await request(port, "POST", base + "/execute/sync", {args: [],
      script: "return [...document.querySelectorAll('#menu-controls button')].findIndex(b => b.textContent === 'Settings')"});
    for (let i = 0; i < settingsIndex; i++) await key("\uE004");
    await key("\uE007"); // Settings
    if (!await waitFor("return document.getElementById('menu-controls').dataset.mode === 'settings'"))
      throw Error("Settings did not open");
    for (let i = 0; i < 7; i++) await key("\uE004");
    await key("\uE007"); // Music toggle
    const toggleFocus = await request(port, "POST", base + "/execute/sync", {
      args: [], script: "return document.activeElement.textContent"
    });
    if (!toggleFocus.includes("Music muted")) throw Error("Settings focus lost: " + toggleFocus);
    await key("\uE00C"); // Escape
    const titleFocus = await waitFor("return document.getElementById('menu-controls').textContent.includes('Start classic')");
    if (!titleFocus) throw Error("Escape did not return to title");

    // Verify an isolated replay iframe can load, play and seek without touching live saves.
    await request(port, "POST", base + "/execute/sync", {args: [], script: `
      const script=document.createElement("script");
      script.textContent=\`(() => {
        try {
          game.runType="classic";resetRun(123);
          for(let i=0;i<120;i++){captureReplayTick();updatePlaying(1/120);}
          if(!finishReplayCapture(false))throw Error("save replay");
          returnToTitle();
          const before=localStorage.getItem(PROFILE_KEY);
          window.addEventListener("message",function watch(e){
            if(e.data?.type==="test-frame-error")document.documentElement.dataset.frameError=e.data.message;
            if(e.data?.type==="soulbound-replay-status"&&e.data.tick>0){
              document.documentElement.dataset.replay=localStorage.getItem(PROFILE_KEY)===before?"passed":"storage changed";
              window.removeEventListener("message",watch);
              replayDialog?.close();
            }
          });
          openReplayViewer();
          const button=document.querySelector(".replay-toolbar button");
          const timer=setInterval(()=>{
            if(replayDialog&&button){button.click();clearInterval(timer);}
          },500);
          setTimeout(()=>{clearInterval(timer);if(!document.documentElement.dataset.replay)
            document.documentElement.dataset.replay="timeout "+(document.documentElement.dataset.frameError||"");replayDialog?.close();},10000);
        }catch(e){document.documentElement.dataset.replay=e.message;}
      })()\`;
      document.documentElement.appendChild(script);script.remove();
    `});
    let replayResult="";
    for(let i=0;i<120;i++){
      replayResult=await request(port,"POST",base+"/execute/sync",{args:[],script:"return document.documentElement.dataset.replay || ''"});
      if(replayResult)break;await sleep(100);
    }
    if(replayResult!=="passed")throw Error("Replay viewer: "+replayResult);

    // Run the same input-driven dungeon bot in the actual browser engine.
    for (const size of [{width: 1280, height: 800}, {width: 640, height: 480}]) {
      await request(port, "POST", base + "/window/rect", size);
      const dungeon = await request(port, "POST", base + "/execute/sync", {args: [], script: `
        const script = document.createElement("script");
        script.textContent = ` + "`" + `(() => {
          try { document.documentElement.dataset.dungeon = JSON.stringify({ok: true, ...playDungeonBrowserRun()}); }
          catch (e) { document.documentElement.dataset.dungeon = JSON.stringify({ok: false, error: e.message}); }
        })()` + "`" + `;
        document.documentElement.appendChild(script); script.remove();
        return JSON.parse(document.documentElement.dataset.dungeon);
      `});
      if (!dungeon.ok || dungeon.rooms < 3) throw Error("Dungeon playthrough: " + JSON.stringify(dungeon));
    }
    await request(port, "POST", base + "/url", {url: url + "?restricted=1"});
    const restricted = await request(port, "POST", base + "/execute/sync", {args: [], script: `
      const script = document.createElement("script");
      script.textContent = \`(() => {
        try {
          resetRun(); playHitSound(); saveSettings(); saveProfile(game.profile);
          endRun(false);
          document.documentElement.dataset.restricted = "passed";
        } catch (error) { document.documentElement.dataset.restricted = error.message; }
      })()\`;
      document.documentElement.appendChild(script); script.remove();
      return document.documentElement.dataset.restricted;
    `});
    if (restricted !== "passed") throw Error("Restricted environment: " + restricted);
    return {status: "passed"};
  } finally {
    if (session) { try { await request(port, "DELETE", "/session/" + session); } catch {} }
    driver.kill();
  }
}
async function main() {
  const names = process.argv.slice(2).filter(arg => arg !== "--require");
  const selected = names.length ? names : Object.keys(engines);
  if (selected.some(name => !engines[name])) throw Error("Use chromium, firefox or webkit");
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(req.url.split("?")[0]);
    const file = path.resolve(root, "." + (name === "/" ? "/index.html" : name));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const type = {".html": "text/html", ".js": "text/javascript", ".css": "text/css"}[path.extname(file)];
      let content = fs.readFileSync(file);
      if (path.extname(file) === ".html") content = content.toString().replace("<head>", `<head><script src="/tests/dungeon-browser-bot.js" defer></script><script>
        if (location.search.includes("restricted")) {
          Object.defineProperty(window, "localStorage", {get() { throw Error("Storage denied"); }});
          window.AudioContext = undefined; window.webkitAudioContext = undefined;
        }
        window.bootErrors = [];
        if(parent!==window)window.addEventListener("error",e=>parent.postMessage({type:"test-frame-error",message:e.message||"resource error"},"*"),true);
        window.addEventListener("error", e => bootErrors.push(e.message || e.target.src || "resource error"), true);
      </script>`);
      res.writeHead(200, {"Content-Type": type || "application/octet-stream"}).end(content);
    } catch { res.writeHead(404).end(); }
  });
  const port = await listen(server);
  let failed = false;
  try {
    for (const name of selected) {
      try {
        const result = await runEngine(name, "http://127.0.0.1:" + port + "/");
        console.log(name + ": " + result.status + (result.reason ? " · " + result.reason : ""));
        if (result.status !== "passed" && process.argv.includes("--require")) failed = true;
      } catch (error) { console.error(name + ": failed · " + error.message); failed = true; }
    }
  } finally { server.close(); }
  if (failed) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
