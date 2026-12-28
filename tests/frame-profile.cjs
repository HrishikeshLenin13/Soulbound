// Profile a live Canvas scene through Chrome DevTools Protocol.
// Set CHROME_BIN for another installation. Use --headed to watch the scene.
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, "." + (req.url.split("?")[0] === "/" ? "/index.html" : req.url.split("?")[0]));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const content = fs.readFileSync(file);
      res.writeHead(200, {"Content-Type": {".html": "text/html", ".js": "text/javascript", ".css": "text/css"}[path.extname(file)] || "text/plain"}).end(content);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "soulbound-profile-"));
  const binary = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const args = ["--remote-debugging-port=0", "--user-data-dir=" + directory, "--no-first-run", "--no-default-browser-check"];
  if (!process.argv.includes("--headed")) args.push("--headless=new");
  const browser = spawn(binary, [...args, "about:blank"], {stdio: ["ignore", "ignore", "pipe"]});
  let socket;
  try {
    const endpoint = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error("Chrome DevTools did not start")), 15000);
      browser.on("error", error => { clearTimeout(timeout); reject(error); });
      browser.on("exit", code => { clearTimeout(timeout); reject(Error("Chrome exited: " + code)); });
      browser.stderr.on("data", chunk => {
        const match = String(chunk).match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) { clearTimeout(timeout); resolve(match[1]); }
      });
    });
    socket = new WebSocket(endpoint);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let id = 0;
    const pending = new Map();
    socket.onmessage = event => {
      const msg = JSON.parse(event.data);
      if (!msg.id || !pending.has(msg.id)) return;
      const {resolve, reject} = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(Error(msg.error.message)); else resolve(msg.result);
    };
    function send(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        const requestId = ++id;
        pending.set(requestId, {resolve, reject});
        socket.send(JSON.stringify({id: requestId, method, params, sessionId}));
      });
    }
    const info = await send("SystemInfo.getInfo");
    const target = await send("Target.createTarget", {url: "about:blank"});
    const {sessionId} = await send("Target.attachToTarget", {targetId: target.targetId, flatten: true});
    const evaluate = async expression => {
      const result = await send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true}, sessionId);
      if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
      return result.result.value;
    };
    await send("Page.enable", {}, sessionId);
    await send("Page.navigate", {url: "http://127.0.0.1:" + server.address().port + "/"}, sessionId);
    let ready = false;
    for (let i = 0; i < 100; i++) {
      if (await evaluate("typeof game !== 'undefined'")) { ready = true; break; }
      await sleep(100);
    }
    if (!ready) throw Error("Game did not load");
    const spiritProfile=process.argv.includes("--spirit");
    const dungeonProfile = process.argv.includes("--dungeon");
    const livingCount=Number(process.argv.find(a=>a.startsWith("--living="))?.split("=")[1])||0;
    const result = await evaluate(`(async () => {
      settings.volume = 0; settings.ambience = 0;
      if (${spiritProfile}) {
        game.warFaction=0;startSpiritMission(0,2,"defend",null,true);
      } else if (${livingCount}) {
        game.runType="endless";resetRun(42);game.runType="training";game.enemies=[];
        for(let i=0;i<${livingCount};i++){const e=new Enemy(25+Math.random()*910,25+Math.random()*490,["shade","brute","spitter"][i%3],1);e.spawnDelay=0;game.enemies.push(e);}
      } else if (${dungeonProfile}) {
        game.runType = "dungeon"; resetRun(42);
        const room = game.dungeon.rooms.find(r => r.type === "combat");
        enterDungeonRoom(room.id, null);
        const points = dungeonSpawnPoints(room, 200);
        for (let i = game.enemies.length; i < 80 && points.length; i++) {
          const point = points[i % points.length];
          game.enemies.push(createRealmEnemy(["wisp","thorn","sniper","mender"][i % 4], point.x, point.y, 10));
        }
      } else {
        game.runType = "adventure"; resetRun(42); beginWave(13);
      }
      if(!${livingCount}&&!${spiritProfile})for (const enemy of game.enemies) {
        enemy.spawnDelay = 0; enemy.state = "recover"; enemy.timer = 10000;
      }
      const drawTimes = [], updateTimes = [];
      for (let i = 0; i < 60; i++) {
        let start = performance.now(); drawScene(); drawTimes.push(performance.now() - start);
        start = performance.now(); updatePlaying(1 / 60); updateTimes.push(performance.now() - start);
      }
      const p95 = values => +values.sort((a, b) => a - b)[Math.floor(values.length * .95)].toFixed(2);
      const cpu = {drawP95Ms: p95(drawTimes), updateP95Ms: p95(updateTimes)};
      const intervals = [];
      let previous = null, warmup = 30;
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error("Animation frames stalled")), 20000);
        function frame(time) {
          if (warmup > 0) warmup--;
          else if (previous !== null) intervals.push(time - previous);
          previous = time;
          if (intervals.length % 8 === 0) spawnParticles(game.particles, 480, 270, 24, "#a78bfa");
          if (intervals.length >= 180) { clearTimeout(timeout); resolve(); }
          else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
      intervals.sort((a, b) => a - b);
      const percentile = p => +intervals[Math.floor((intervals.length - 1) * p)].toFixed(2);
      return {cpu, frames: intervals.length, p50Ms: percentile(.5), p95Ms: percentile(.95),
        p99Ms: percentile(.99), maxMs: percentile(1), heapBytes: performance.memory?.usedJSHeapSize ?? null,
        enemies: game.enemies.length, particles: game.particles.length};
    })()`);
    let audio = null;
    if (process.argv.includes("--audio")) {
      audio = await evaluate(`(async () => {
        const offline = new OfflineAudioContext(2, 48000, 48000);
        const originalContext = getAudioContext;
        const originalVolume = settings.volume;
        const originalMute = settings.effectsMuted;
        try {
          getAudioContext = () => offline;
          settings.volume = 1; settings.effectsMuted = false;
          for (let i = 0; i < 12; i++) {
            if (i % 3 === 0) playHurtSound();
            else if (i % 3 === 1) playHitSound();
            else playSwingSound(3);
          }
          const buffer = await offline.startRendering();
          let peak = 0, squareSum = 0, samples = 0;
          for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
            for (const sample of buffer.getChannelData(channel)) {
              peak = Math.max(peak, Math.abs(sample)); squareSum += sample * sample; samples++;
            }
          }
          return {peak: +peak.toFixed(4), rms: +Math.sqrt(squareSum / samples).toFixed(4),
            clipped: peak >= 1, sampleRate: buffer.sampleRate, voices: 12};
        } finally {
          getAudioContext = originalContext; settings.volume = originalVolume; settings.effectsMuted = originalMute;
        }
      })()`);
    }
    console.log(JSON.stringify({mode: process.argv.includes("--headed") ? "headed" : "headless",
      gpu: info.gpu?.devices?.map(d => ({vendor: d.vendorString, device: d.deviceString})),
      canvasStatus: info.gpu?.featureStatus?.canvas_oop_rasterization || info.gpu?.featureStatus?.["2d_canvas"],
      workload: spiritProfile ? "Spirit War battlefield, active enemies and particles" : livingCount ? "Living stress, "+livingCount+" active enemies" : dungeonProfile ? "Dungeon, 80 enemies and particles" : "Adventure wave 13, active Canvas and particles", ...result, offlineAudio: audio}, null, 2));
  } finally {
    if (socket) socket.close();
    browser.kill();
    await new Promise(resolve => server.close(resolve));
    await new Promise(resolve => browser.exitCode !== null || browser.signalCode !== null ? resolve() : browser.once("exit", resolve));
    fs.rmSync(directory, {recursive: true, force: true});
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
