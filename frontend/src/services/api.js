/**
 * API Service — all HTTP communication with the FastAPI backend.
 * All requests use relative /api/... paths, forwarded via Vite proxy.
 */

async function request(url, options = {}) {
    const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    if (!res.ok) {
        const errorBody = await res.text();
        throw new Error(`HTTP ${res.status}: ${errorBody}`);
    }
    if (res.status === 204) return null;
    return res.json();
}

export const api = {
    health: () => request("/api/health"),
    runSimulation: (params) =>
        request("/api/simulations/", { method: "POST", body: JSON.stringify(params) }),
    getSimulations: () => request("/api/simulations/"),
    getSimulation: (id) => request(`/api/simulations/${id}`),
    deleteSimulation: (id) =>
        request(`/api/simulations/${id}`, { method: "DELETE" }),
    deleteAllSimulations: () =>
        request("/api/simulations/", { method: "DELETE" }),
    getWeather: (city) => request(`/api/weather/${encodeURIComponent(city)}`),
    getCities: () => request("/api/cities/"),
};
