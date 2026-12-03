import { World } from "./world.js";
import { Renderer } from "./renderer.js";

const EJECT_INTERVAL_MS = 90;
const LEADERBOARD_INTERVAL_MS = 400;

export class Game {
    constructor({ canvas, minimap, leaderboardList, scoreValue, pauseOverlay }) {
        this.renderer = new Renderer(canvas, minimap);
        this.canvas = canvas;
        this.leaderboardList = leaderboardList;
        this.scoreValue = scoreValue;
        this.pauseOverlay = pauseOverlay;
        this.mouseX = 0;
        this.mouseY = 0;
        this.running = false;
        this.paused = false;
        this.ejecting = false;
        this.lastEjectAt = 0;
        this.onGameOver = () => {};

        window.addEventListener("mousemove", (event) => {
            this.mouseX = event.clientX;
            this.mouseY = event.clientY;
        });
        window.addEventListener("keydown", (event) => this.handleKeyDown(event));
        window.addEventListener("keyup", (event) => {
            if (event.code === "KeyW") {
                this.ejecting = false;
            }
        });
        window.addEventListener("blur", () => {
            this.ejecting = false;
        });
    }

    start(mode, playerName) {
        this.demo = false;
        this.world = new World(mode, playerName);
        this.stats = {
            startedAt: new Date(),
            foodEaten: 0,
            cellsEaten: 0,
            maxMass: Math.floor(this.world.player.totalMass),
            bestRank: Infinity,
        };
        this.world.on("foodEaten", () => {
            this.stats.foodEaten += 1;
        });
        this.world.on("cellEaten", () => {
            this.stats.cellsEaten += 1;
        });
        const center = this.world.player.center;
        this.camera = { x: center.x, y: center.y, scale: this.targetScale() };
        this.mouseX = window.innerWidth / 2;
        this.mouseY = window.innerHeight / 2;
        this.paused = false;
        this.pauseOverlay.classList.add("hidden");
        this.running = true;
        this.simTime = 0;
        this.lastFrame = performance.now();
        this.nextLeaderboardAt = 0;
        const token = {};
        this.loopToken = token;
        requestAnimationFrame((time) => this.loop(time, token));
    }

    startDemo(mode) {
        this.demo = true;
        this.world = new World(mode, "");
        this.world.player.cells = [];
        this.world.owners = this.world.owners.filter((owner) => owner !== this.world.player);
        this.camera = { x: this.world.size / 2, y: this.world.size / 2, scale: 0.55 };
        this.paused = false;
        this.pauseOverlay.classList.add("hidden");
        this.running = true;
        this.simTime = 0;
        this.lastFrame = performance.now();
        const token = {};
        this.loopToken = token;
        requestAnimationFrame((time) => this.loop(time, token));
    }

    stop() {
        this.running = false;
    }

    handleKeyDown(event) {
        if (!this.running || this.demo) {
            return;
        }
        if (event.code === "KeyP" || event.code === "Escape") {
            this.togglePause();
            return;
        }
        if (this.paused) {
            return;
        }
        if (event.code === "Space") {
            event.preventDefault();
            if (!event.repeat) {
                this.updatePlayerTarget();
                this.world.split(this.world.player);
            }
        } else if (event.code === "KeyW") {
            this.ejecting = true;
        }
    }

    togglePause() {
        this.paused = !this.paused;
        this.pauseOverlay.classList.toggle("hidden", !this.paused);
        if (!this.paused) {
            this.lastFrame = performance.now();
        }
    }

    loop(time, token) {
        if (!this.running || token !== this.loopToken) {
            return;
        }
        const elapsed = Math.min(time - this.lastFrame, 50);
        this.lastFrame = time;

        if (this.demo) {
            this.simTime += elapsed;
            this.world.update(elapsed / (1000 / 60), this.simTime);
            this.followLeader(elapsed);
            this.renderer.render(this.world, this.camera);
            requestAnimationFrame((next) => this.loop(next, token));
            return;
        }

        if (!this.paused) {
            this.simTime += elapsed;
            this.updatePlayerTarget();
            if (this.ejecting && this.simTime - this.lastEjectAt > EJECT_INTERVAL_MS) {
                this.world.eject(this.world.player);
                this.lastEjectAt = this.simTime;
            }
            this.world.update(elapsed / (1000 / 60), this.simTime);
            this.trackStats();
            this.updateCamera(elapsed);
        }

        this.renderer.render(this.world, this.camera);

        if (this.world.player.cells.length === 0) {
            this.finish();
            return;
        }
        requestAnimationFrame((next) => this.loop(next, token));
    }

    followLeader(elapsed) {
        const leader = this.world.owners.reduce((best, owner) =>
            (!best || owner.totalMass > best.totalMass ? owner : best), null);
        if (!leader || leader.cells.length === 0) {
            return;
        }
        const center = leader.center;
        const follow = Math.min(1, elapsed / 1500);
        this.camera.x += (center.x - this.camera.x) * follow;
        this.camera.y += (center.y - this.camera.y) * follow;
    }

    updatePlayerTarget() {
        const player = this.world.player;
        player.targetX = this.camera.x + (this.mouseX - window.innerWidth / 2) / this.camera.scale;
        player.targetY = this.camera.y + (this.mouseY - window.innerHeight / 2) / this.camera.scale;
    }

    targetScale() {
        const totalRadius = this.world.player.cells.reduce((sum, cell) => sum + cell.radius, 0) || 40;
        const screenFactor = Math.max(window.innerWidth / 1920, window.innerHeight / 1080);
        return Math.pow(Math.min(64 / totalRadius, 1), 0.4) * screenFactor * 1.2;
    }

    updateCamera(elapsed) {
        if (this.world.player.cells.length === 0) {
            return;
        }
        const center = this.world.player.center;
        const follow = Math.min(1, elapsed / 60);
        this.camera.x += (center.x - this.camera.x) * follow;
        this.camera.y += (center.y - this.camera.y) * follow;
        this.camera.scale += (this.targetScale() - this.camera.scale) * Math.min(1, elapsed / 400);
    }

    trackStats() {
        const mass = Math.floor(this.world.player.totalMass);
        this.stats.maxMass = Math.max(this.stats.maxMass, mass);
        this.scoreValue.textContent = mass;
        if (this.simTime >= this.nextLeaderboardAt) {
            this.nextLeaderboardAt = this.simTime + LEADERBOARD_INTERVAL_MS;
            const board = this.world.leaderboard();
            const rank = board.findIndex((entry) => entry.isPlayer) + 1;
            if (rank > 0) {
                this.stats.bestRank = Math.min(this.stats.bestRank, rank);
            }
            this.renderLeaderboard(board, rank);
        }
    }

    renderLeaderboard(board, rank) {
        const items = board.slice(0, 10).map((entry, index) => {
            const li = document.createElement("li");
            li.textContent = `${index + 1}. ${entry.name}`;
            if (entry.isPlayer) {
                li.classList.add("me");
            }
            return li;
        });
        if (rank > 10) {
            const li = document.createElement("li");
            li.textContent = `${rank}. ${this.world.player.name}`;
            li.classList.add("me");
            items.push(li);
        }
        this.leaderboardList.replaceChildren(...items);
    }

    finish() {
        this.running = false;
        this.ejecting = false;
        const timeAliveSeconds = Math.round(this.simTime / 1000);
        this.onGameOver({
            modeCode: this.world.mode.code,
            finalMass: 0,
            maxMass: Math.max(1, this.stats.maxMass),
            foodEaten: this.stats.foodEaten,
            cellsEaten: this.stats.cellsEaten,
            timeAliveSeconds,
            bestRank: Number.isFinite(this.stats.bestRank) ? this.stats.bestRank : 1,
            startedAt: this.stats.startedAt.toISOString(),
        });
    }
}
