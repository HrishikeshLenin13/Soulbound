const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createGame(seed = 1) {
  let randomState = seed >>> 0;
  const math = Object.create(Math);
  math.random = () => {
    randomState = (1664525 * randomState + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  const handlers = {};
  const storage = new Map();
  const canvas = {
    width: 960, height: 540,
    getContext() { return { save() {}, restore() {}, fillRect() {} }; },
    addEventListener(name, handler) { handlers["canvas:" + name] = handler; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; }
  };
  const sandbox = {
    Math: math, TextEncoder,
    document: {
      hidden: false,
      getElementById(id) { return id === "arena" ? canvas : null; },
      addEventListener(name, handler) { handlers["document:" + name] = handler; },
    },
    window: { addEventListener(name, handler) { handlers[name] = handler; } },
    localStorage: {
      getItem(key) { return storage.get(key) ?? null; },
      setItem(key, value) { storage.set(key, value); }
    },
    requestAnimationFrame() {},
    performanceMonitor: {update() {}},
  };
  const context = vm.createContext(sandbox);
  const run = source => vm.runInContext(source, context);
  for (const file of ["presentation", "awakening-assets", "awakening", "awakening-combat", "awakening-mastery", "awakening-ui", "armory", "tutorial", "builds", "living-combat", "boss-combat", "combat-lab", "player", "enemies", "awakening-training", "awakening-trials", "spatial", "combat", "abilities", "blessings", "particles", "audio", "ui", "realms", "variants", "realm-bosses", "profile", "gamepad", "menus", "dungeon-engine", "equipment", "forge", "dungeon-skills", "sanctuary", "dungeon-bosses", "dungeon-art", "dungeon-save", "dungeon-mode", "expedition", "world-data", "spirit-factions", "spirit-encounters", "spirit-battlefield", "spirit-companions", "spirit-equipment", "spirit-story", "spirit-mastery", "spirit-atlas", "spirit-save", "spirit-profile", "spirit-endgame", "spirit-menu", "world-loadout", "world-progress", "world-rivals", "raids", "challenges", "world-tactics", "world-mode", "world-replay", "world-ui", "game", "touch-controls"]) {
    run(fs.readFileSync(path.join(__dirname, "..", "js", file + ".js"), "utf8"));
  }
  run("drawScene = function () {};");
  function key(value, repeat = false) {
    handlers.keydown({ key: value, repeat, preventDefault() {} });
  }
  function release(value) { handlers.keyup({ key: value }); }
  return { run, key, release, handlers, storage };
}

module.exports = { createGame };
