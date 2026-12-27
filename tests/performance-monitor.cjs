const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const handlers = {}, nodes = new Map();
function element() {
  return {
    hidden: false, style: {}, textContent: "", attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, element());
      return nodes.get(selector);
    }
  };
}
let panel;
const document = {
  hidden: false,
  body: {appendChild(node) { panel = node; }},
  createElement: element,
  addEventListener(name, fn) { handlers[name] = fn; }
};
const window = {addEventListener(name, fn) { handlers[name] = fn; }};
const context = vm.createContext({document, window});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/performance.js"), "utf8"), context);
const run = source => vm.runInContext(source, context);
assert.equal(panel.hidden, true);
let prevented = false;
handlers.keydown({code: "F2", preventDefault() { prevented = true; }});
assert.equal(prevented, true);
assert.equal(panel.hidden, false);
handlers.keydown({code: "F2", repeat: true, preventDefault() {}});
assert.equal(panel.hidden, false);
run("for(let t=0;t<=500;t+=10)performanceMonitor.update(t)");
assert.equal(run("performanceMonitor.fps"), 100);
assert.equal(run("performanceMonitor.frameTime"), 10);
assert.equal(run("performanceMonitor.minFPS"), 100);
assert.equal(nodes.get("polyline").attributes.points.length > 0, true);
run("for(let t=520;t<=1020;t+=20)performanceMonitor.update(t)");
assert.equal(run("performanceMonitor.minFPS"), 50);
assert.equal(run("performanceMonitor.maxFPS"), 100);
assert.equal(panel.style.color, "#facc15");
run("for(let t=1070;t<=1570;t+=50)performanceMonitor.update(t)");
assert.equal(panel.style.color, "#f87171");
document.hidden = true;
handlers.visibilitychange();
run("performanceMonitor.update(9000)");
document.hidden = false;
run("performanceMonitor.update(10000)");
assert.equal(run("performanceMonitor.frames"), 0);
run("for(let t=10010;t<=45000;t+=10)performanceMonitor.update(t)");
assert.equal(run("performanceMonitor.history.length"), 60);
handlers.keydown({key: "F2", preventDefault() {}});
assert.equal(panel.hidden, true);
console.log("Performance sampling, graph, warnings, visibility and F2 toggle passed.");
