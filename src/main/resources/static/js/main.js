import { api } from "./api.js";
import { Game } from "./game.js";

const STORAGE_KEY = "agario.playerId";
const MODE_KEY = "agario.mode";
const XP_PER_LEVEL = 1000;

const MODE_ART = {
    EASY: [[30, 20, 34], [62, 52, 18], [20, 62, 14]],
    NORMAL: [[22, 18, 40], [64, 22, 16], [58, 58, 22], [18, 66, 10]],
    HARD: [[44, 40, 20], [14, 14, 12], [72, 16, 12], [14, 70, 12], [74, 72, 12], [44, 6, 8], [44, 82, 8]],
};

const $ = (id) => document.getElementById(id);

const state = {
    player: null,
    stats: null,
    modes: [],
    selectedMode: localStorage.getItem(MODE_KEY) || "NORMAL",
    activeTab: "best",
};

const game = new Game({
    canvas: $("game"),
    minimap: $("minimap"),
    leaderboardList: $("leaderboard-list"),
    scoreValue: $("score-value"),
    pauseOverlay: $("pause-overlay"),
});

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatDate(iso) {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
}

function show(element, visible) {
    element.classList.toggle("hidden", !visible);
}

function colorFor(name) {
    let hash = 0;
    for (const char of name) {
        hash = (hash * 31 + char.charCodeAt(0)) % 360;
    }
    return `hsl(${hash}, 70%, 50%)`;
}

function currentMode() {
    return state.modes.find((m) => m.code === state.selectedMode) || state.modes[0];
}

function sessionTable(sessions, showRankColumn) {
    if (sessions.length === 0) {
        return `<p class="empty">No games yet. Go eat something!</p>`;
    }
    const rows = sessions.map((s, index) => `
        <tr>
            ${showRankColumn ? `<td>${index + 1}.</td>` : ""}
            <td class="mass">${s.maxMass}</td>
            <td>${s.modeName}</td>
            <td>${formatTime(s.timeAliveSeconds)}</td>
            <td>#${s.bestRank}</td>
            <td>${formatDate(s.endedAt)}</td>
        </tr>`).join("");
    return `
        <table>
            <thead><tr>${showRankColumn ? "<th></th>" : ""}<th>Mass</th><th>Mode</th><th>Time</th><th>Top</th><th>Date</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>`;
}

function statsTable(stats) {
    const t = stats.totals;
    const perMode = stats.perMode.map((m) => `
        <tr><td>${m.modeName}</td><td>${m.gamesPlayed}</td><td class="mass">${m.bestMass}</td></tr>`).join("");
    return `
        <table class="summary">
            <tr><td>Games played</td><td>${t.gamesPlayed}</td></tr>
            <tr><td>Highest mass</td><td>${t.bestMass}</td></tr>
            <tr><td>Top position</td><td>${t.bestRank ? "#" + t.bestRank : "-"}</td></tr>
            <tr><td>Food eaten</td><td>${t.totalFoodEaten}</td></tr>
            <tr><td>Cells eaten</td><td>${t.totalCellsEaten}</td></tr>
            <tr><td>Total time alive</td><td>${formatTime(t.totalTimeAliveSeconds)}</td></tr>
        </table>
        ${perMode ? `<h4>Per mode</h4><table><thead><tr><th>Mode</th><th>Games</th><th>Best</th></tr></thead><tbody>${perMode}</tbody></table>` : ""}`;
}

async function loadTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".tab").forEach((button) => button.classList.toggle("active", button.dataset.tab === tab));
    ["best", "recent", "stats"].forEach((name) => show($(`tab-${name}`), name === tab));
    const container = $(`tab-${tab}`);
    if (!state.player) {
        container.innerHTML = `<p class="empty">Enter a nick and press Play.<br>Your results will be saved here.</p>`;
        return;
    }
    try {
        if (tab === "best") {
            container.innerHTML = sessionTable(await api.best(state.player.id, state.selectedMode), true);
        } else if (tab === "recent") {
            container.innerHTML = sessionTable(await api.recent(state.player.id), false);
        } else {
            container.innerHTML = statsTable(state.stats || await api.stats(state.player.id));
        }
    } catch (error) {
        container.innerHTML = `<p class="error">${error.message}</p>`;
    }
}

function renderProfile() {
    const name = state.player?.nickname || "Guest";
    $("player-name").textContent = name;
    $("avatar").textContent = name.charAt(0).toUpperCase();
    $("avatar").style.background = state.player ? colorFor(name) : "#9e9e9e";
    show($("logout"), Boolean(state.player));

    const totals = state.stats?.totals;
    const xp = totals ? totals.totalFoodEaten + totals.totalCellsEaten * 25 + totals.totalTimeAliveSeconds : 0;
    const level = Math.floor(xp / XP_PER_LEVEL) + 1;
    const levelXp = xp % XP_PER_LEVEL;
    $("games-played").textContent = totals?.gamesPlayed ?? 0;
    $("best-mass").textContent = totals?.bestMass ?? 0;
    $("level").textContent = level;
    $("xp-text").textContent = `${levelXp}/${XP_PER_LEVEL} XP`;
    $("xp-fill").style.width = `${(levelXp / XP_PER_LEVEL) * 100}%`;
}

async function refreshPlayer() {
    state.stats = null;
    if (state.player) {
        try {
            state.stats = await api.stats(state.player.id);
        } catch {
            state.stats = null;
        }
    }
    renderProfile();
    loadTab(state.activeTab);
}

function renderModes() {
    $("mode-list").replaceChildren(...state.modes.map((mode) => {
        const div = document.createElement("div");
        div.className = `mode ${mode.code.toLowerCase()}` + (mode.code === state.selectedMode ? " selected" : "");
        const art = document.createElement("div");
        art.className = "mode-art";
        for (const [x, y, size] of MODE_ART[mode.code] || MODE_ART.NORMAL) {
            const dot = document.createElement("i");
            dot.style.left = `${x}%`;
            dot.style.top = `${y}%`;
            dot.style.width = `${size}px`;
            dot.style.height = `${size}px`;
            art.appendChild(dot);
        }
        const label = document.createElement("span");
        label.textContent = mode.name;
        const bots = document.createElement("small");
        bots.textContent = `${mode.botCount} bots`;
        div.append(art, label, bots);
        div.addEventListener("click", () => {
            state.selectedMode = mode.code;
            localStorage.setItem(MODE_KEY, mode.code);
            renderModes();
            if (state.activeTab === "best") {
                loadTab("best");
            }
        });
        return div;
    }));
}

function showMenu() {
    show($("hud"), false);
    show($("game-over"), false);
    show($("menu"), true);
    if (state.player) {
        $("nickname").value = state.player.nickname;
    }
    renderModes();
    refreshPlayer();
    game.startDemo(currentMode());
}

function startGame() {
    show($("menu"), false);
    show($("game-over"), false);
    show($("hud"), true);
    game.start(currentMode(), state.player.nickname);
}

async function handleGameOver(result) {
    show($("hud"), false);
    show($("game-over"), true);
    show($("new-best"), false);
    $("save-error").textContent = "";
    $("go-max-mass").textContent = result.maxMass;
    $("go-food").textContent = result.foodEaten;
    $("go-cells").textContent = result.cellsEaten;
    $("go-time").textContent = formatTime(result.timeAliveSeconds);
    $("go-rank").textContent = "#" + result.bestRank;
    $("go-prev").textContent = "...";
    try {
        const saved = await api.submitSession(state.player.id, result);
        show($("new-best"), saved.personalBest);
        $("go-prev").textContent = saved.previousBest ?? "-";
    } catch (error) {
        $("go-prev").textContent = "-";
        $("save-error").textContent = "Could not save result: " + error.message;
    }
    $("play-again").focus();
}

game.onGameOver = handleGameOver;

$("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    $("login-error").textContent = "";
    const nickname = $("nickname").value.trim();
    try {
        if (!state.player || state.player.nickname.toLowerCase() !== nickname.toLowerCase()) {
            state.player = await api.login(nickname);
            localStorage.setItem(STORAGE_KEY, state.player.id);
        }
        startGame();
    } catch (error) {
        $("login-error").textContent = error.message;
    }
});

$("logout").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state.player = null;
    $("nickname").value = "";
    $("nickname").focus();
    refreshPlayer();
});

document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => loadTab(button.dataset.tab));
});

document.querySelectorAll(".ad-link").forEach((link) => {
    link.addEventListener("click", (event) => event.preventDefault());
});

$("play-again").addEventListener("click", startGame);
$("to-menu").addEventListener("click", showMenu);

async function init() {
    try {
        state.modes = await api.modes();
    } catch (error) {
        $("login-error").textContent = "Server unavailable: " + error.message;
        return;
    }
    if (!state.modes.some((m) => m.code === state.selectedMode)) {
        state.selectedMode = state.modes[0]?.code;
    }
    const storedId = localStorage.getItem(STORAGE_KEY);
    if (storedId) {
        try {
            state.player = await api.player(storedId);
        } catch {
            localStorage.removeItem(STORAGE_KEY);
        }
    }
    showMenu();
    if (!state.player) {
        $("nickname").focus();
    }
}

init();
