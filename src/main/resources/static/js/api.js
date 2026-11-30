async function request(path, options = {}) {
    const response = await fetch(path, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    const text = await response.text();
    const body = text ? JSON.parse(text) : null;
    if (!response.ok) {
        const fieldMessage = body?.fieldErrors ? Object.values(body.fieldErrors)[0] : null;
        throw new Error(fieldMessage || body?.message || `Request failed (${response.status})`);
    }
    return body;
}

export const api = {
    login: (nickname) => request("/api/players", { method: "POST", body: JSON.stringify({ nickname }) }),
    player: (id) => request(`/api/players/${id}`),
    modes: () => request("/api/game-modes"),
    submitSession: (playerId, session) =>
        request(`/api/players/${playerId}/sessions`, { method: "POST", body: JSON.stringify(session) }),
    best: (playerId, mode, limit = 10) =>
        request(`/api/players/${playerId}/sessions/best?limit=${limit}${mode ? `&mode=${mode}` : ""}`),
    recent: (playerId, limit = 10) => request(`/api/players/${playerId}/sessions/recent?limit=${limit}`),
    stats: (playerId) => request(`/api/players/${playerId}/stats`),
};
