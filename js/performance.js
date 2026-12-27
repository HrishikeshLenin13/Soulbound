// Recovered from the VS Code backup. Sample the game loop's timestamps so the
// overlay measures the same frames the game renders.
class PerformanceMonitor {
    constructor() {
        this.frames = 0;
        this.fps = 0;
        this.lastTime = null;
        this.sampleStart = null;
        this.visible = false;
        this.minFPS = Infinity;
        this.maxFPS = 0;
        this.history = [];
        this.historyLimit = 60;
        this.frameTime = 0;

        this.panel = document.createElement("div");
        this.panel.id = "performance-panel";
        this.panel.hidden = true;
        this.panel.setAttribute("role", "region");
        this.panel.setAttribute("aria-label", "Performance monitor");
        this.panel.innerHTML = `
            <h3>Performance</h3>
            <div>FPS: <span data-stat="fps">—</span></div>
            <div>Minimum: <span data-stat="min">—</span></div>
            <div>Maximum: <span data-stat="max">—</span></div>
            <div>Frame interval (avg): <span data-stat="interval">—</span></div>
            <svg viewBox="0 0 180 44" aria-hidden="true">
                <path d="M0 43 H180" />
                <polyline points="" />
            </svg>
            <small>F2 · toggle</small>
        `;
        document.body.appendChild(this.panel);
        this.stats = {};
        for (const name of ["fps", "min", "max", "interval"]) {
            this.stats[name] = this.panel.querySelector(`[data-stat="${name}"]`);
        }
        this.graph = this.panel.querySelector("polyline");

        window.addEventListener("keydown", event => {
            if ((event.code === "F2" || event.key === "F2") && !event.repeat) {
                event.preventDefault();
                this.toggle();
            }
        });
        document.addEventListener("visibilitychange", () => this.resetClock());
    }

    resetClock() {
        this.frames = 0;
        this.lastTime = null;
        this.sampleStart = null;
    }

    toggle() {
        this.visible = !this.visible;
        this.panel.hidden = !this.visible;
        if (this.visible) this.render();
    }

    update(time) {
        if (document.hidden || !Number.isFinite(time)) {
            this.resetClock();
            return;
        }
        if (this.lastTime === null || time < this.lastTime) {
            this.lastTime = time;
            this.sampleStart = time;
            this.frames = 0;
            return;
        }
        if (time === this.lastTime) return;
        this.lastTime = time;
        this.frames++;
        const elapsed = time - this.sampleStart;
        if (elapsed < 500) return;

        this.fps = Math.round(this.frames * 1000 / elapsed);
        this.frameTime = elapsed / this.frames;
        this.recordStats();
        this.frames = 0;
        this.sampleStart = time;
        if (this.visible) this.render();
    }

    recordStats() {
        this.minFPS = Math.min(this.minFPS, this.fps);
        this.maxFPS = Math.max(this.maxFPS, this.fps);
        this.history.push(this.fps);
        if (this.history.length > this.historyLimit) this.history.shift();
    }

    render() {
        this.stats.fps.textContent = this.history.length ? String(this.fps) : "—";
        this.stats.min.textContent = this.history.length ? String(this.minFPS) : "—";
        this.stats.max.textContent = this.history.length ? String(this.maxFPS) : "—";
        this.stats.interval.textContent = this.history.length ? this.frameTime.toFixed(2) + " ms" : "—";
        this.panel.style.color = this.history.length ? this.getPerformanceColor() : "#cbd5e1";
        const ceiling = Math.max(60, this.maxFPS);
        this.graph.setAttribute("points", this.history.map((fps, i) => {
            const x = i * 180 / (this.historyLimit - 1);
            const y = 43 - Math.min(1, fps / ceiling) * 42;
            return x.toFixed(1) + "," + y.toFixed(1);
        }).join(" "));
    }

    getPerformanceColor() {
        if (this.fps >= 55) return "#4ade80";
        if (this.fps >= 30) return "#facc15";
        return "#f87171";
    }
}

const performanceMonitor = new PerformanceMonitor();
