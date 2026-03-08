/**
 * useSimulation — central state management hook.
 *
 * Real weather flow (when use_real_weather is checked):
 * 1. Frontend calls GET /api/weather/{city}
 * 2. If is_raining → uses live rainfall, shows green toast
 * 3. If not raining → uses city preset, shows yellow toast
 * 4. If API error → shows red toast, uses preset
 * 5. Calls POST /api/simulations with final rainfall value
 *
 * Client-side fallback engine runs if backend is unreachable.
 */
import { useState, useCallback, useRef, useEffect } from "react";
import { api } from "../services/api";

// ─── City presets ─────────────────────────────────────────────────────────────
export const CITY_PRESETS = {
    Mumbai: { avg_rainfall: 65, monsoon_peak: 95 },
    Chennai: { avg_rainfall: 55, monsoon_peak: 85 },
    Kolkata: { avg_rainfall: 50, monsoon_peak: 75 },
    Delhi: { avg_rainfall: 35, monsoon_peak: 60 },
    Bengaluru: { avg_rainfall: 40, monsoon_peak: 65 },
    Hyderabad: { avg_rainfall: 38, monsoon_peak: 60 },
    Jaipur: { avg_rainfall: 25, monsoon_peak: 45 },
    Ahmedabad: { avg_rainfall: 30, monsoon_peak: 50 },
    Pune: { avg_rainfall: 45, monsoon_peak: 70 },
    Lucknow: { avg_rainfall: 32, monsoon_peak: 55 },
};

// ─── Client-side fallback engine ─────────────────────────────────────────────
const SURFACE_ABS = { concrete: 0.05, soil: 0.35, grass: 0.45, water_body: 0.02 };
const SURFACE_DRN = { concrete: 0.15, soil: 0.10, grass: 0.08, water_body: 0.30 };

function seededRNG(seed) {
    let s = seed;
    return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
}
function buildClientGrid(size, city, absorption, drainage) {
    const rng = seededRNG(city.charCodeAt(0) * 997 + size);
    const surfs = ["concrete", "soil", "grass", "water_body"], wts = [0.55, 0.25, 0.15, 0.05];
    return Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => {
            const cx = c / size - 0.5, cy = r / size - 0.5;
            const elev = 10 - 8 * (1 - Math.sqrt(cx * cx + cy * cy)) + rng() * 4;
            let rv = rng(), acc = 0, surf = surfs[0];
            for (let i = 0; i < surfs.length; i++) { acc += wts[i]; if (rv < acc) { surf = surfs[i]; break; } }
            return { elevation: elev, surface: surf, absorption: SURFACE_ABS[surf] * (absorption / 0.15), drainage: SURFACE_DRN[surf] * (drainage / 0.10), water: 0 };
        })
    );
}
function clientStep(cells, rainfall, size) {
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells[r][c].water += rainfall;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
        const cl = cells[r][c];
        cl.water = Math.max(0, cl.water - cl.water * (cl.absorption + cl.drainage) * 0.1);
    }
    const d = Array.from({ length: size }, () => new Float32Array(size));
    const D = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
        const cl = cells[r][c]; if (!cl.water) continue;
        const sh = cl.elevation + cl.water; let tot = 0; const lo = [];
        for (const [dr, dc] of D) { const nr = r + dr, nc = c + dc; if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue; const nb = cells[nr][nc]; const nh = nb.elevation + nb.water; if (nh < sh) { const df = sh - nh; tot += df; lo.push([nr, nc, df]); } }
        if (!lo.length) continue;
        for (const [nr, nc, df] of lo) { const a = Math.min(cl.water * 0.1 * (df / tot), cl.water * 0.1); d[r][c] -= a; d[nr][nc] += a; }
    }
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells[r][c].water = Math.max(0, cells[r][c].water + d[r][c]);
}
function runClientSim(params) {
    const size = parseInt(String(params.grid_size).split("x")[0]);
    const cells = buildClientGrid(size, params.city, params.absorption_rate, params.drainage_rate);
    const rfpm = params.rainfall_intensity / 60;
    const ts = []; let pk = 0, pkS = 0;
    for (let step = 0; step < params.simulation_duration; step++) {
        clientStep(cells, rfpm, size);
        const grid = cells.map(row => row.map(cl => Math.round(cl.water * 10000) / 10000));
        const fl = grid.flat(), mx = Math.max(...fl), av = fl.reduce((a, b) => a + b, 0) / fl.length, af = fl.filter(v => v > 0.5).length;
        if (mx > pk) { pk = mx; pkS = step + 1; }
        ts.push({ step, grid, max_depth: mx, avg_depth: av, affected_cells: af });
    }
    const tot = size * size, lastFl = ts[ts.length - 1]?.grid.flat() || [], totAf = lastFl.filter(v => v > 0.5).length;
    const pkTs = ts[pkS - 1] || ts[ts.length - 1];
    return {
        simulation_id: `client-${Date.now()}`, city: params.city,
        parameters: { grid_size: size, rainfall_intensity: params.rainfall_intensity, simulation_duration: params.simulation_duration, absorption_rate: params.absorption_rate, drainage_rate: params.drainage_rate, used_real_weather: false },
        timesteps: ts,
        summary: { peak_flood_depth: Math.round(pk * 100) / 100, total_affected_cells: totAf, affected_percentage: Math.round(totAf / tot * 1000) / 10, flood_duration_steps: ts.filter(t => t.max_depth > 1).length, avg_depth_at_peak: Math.round((pkTs?.avg_depth || 0) * 100) / 100 },
        created_at: new Date().toISOString(), _fallback: true,
    };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useSimulation({ addToast } = {}) {
    const [simulationData, setSimulationData] = useState(null);
    const [history, setHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);
    const [backendAvailable, setBackendAvailable] = useState(true);
    const [liveWeather, setLiveWeather] = useState(null);
    const playTimer = useRef(null);

    const toast = useCallback((type, message) => {
        if (addToast) addToast({ type, message });
    }, [addToast]);

    useEffect(() => {
        api.health().then(() => setBackendAvailable(true)).catch(() => setBackendAvailable(false));
        api.getSimulations().then(setHistory).catch(() => { });
    }, []);

    useEffect(() => {
        if (!isPlaying || !simulationData) return;
        const total = simulationData.timesteps.length;
        playTimer.current = setInterval(() => {
            setCurrentStep(prev => {
                if (prev >= total - 1) { setIsPlaying(false); clearInterval(playTimer.current); return prev; }
                return prev + 1;
            });
        }, 1000 / playbackSpeed);
        return () => clearInterval(playTimer.current);
    }, [isPlaying, playbackSpeed, simulationData]);

    /**
     * Fetch live weather and determine effective rainfall intensity.
     * Returns { intensity, weatherData } and fires appropriate toast.
     */
    const resolveWeather = useCallback(async (city, useReal, fallbackIntensity) => {
        if (!useReal || !backendAvailable) return { intensity: fallbackIntensity, weatherData: null };
        try {
            const w = await api.getWeather(city);
            setLiveWeather(w);
            if (w.api_status === "success" && w.is_raining) {
                const live = w.rainfall_1h;
                toast("success", `🌧️ Using live rainfall: ${live.toFixed(1)} mm/hr for ${city}`);
                return { intensity: live, weatherData: w };
            } else if (w.api_status === "success") {
                const preset = CITY_PRESETS[city]?.avg_rainfall || fallbackIntensity;
                toast("warn", `☀️ No rain in ${city} right now. Using preset: ${preset} mm/hr`);
                return { intensity: preset, weatherData: w };
            } else {
                toast("error", `⚠️ Weather API error for ${city}. Using preset data.`);
                return { intensity: fallbackIntensity, weatherData: null };
            }
        } catch {
            toast("error", `⚠️ Weather API unavailable. Using preset data.`);
            return { intensity: fallbackIntensity, weatherData: null };
        }
    }, [backendAvailable, toast]);

    const runSimulation = useCallback(async (params) => {
        setIsLoading(true);
        setError(null);
        setIsPlaying(false);
        setCurrentStep(0);
        setLiveWeather(null);

        try {
            // Resolve rainfall (handles real weather + toasts)
            const { intensity } = await resolveWeather(params.city, params.use_real_weather, params.rainfall_intensity);
            const finalParams = { ...params, rainfall_intensity: intensity };

            let data;
            if (backendAvailable) {
                try {
                    data = await api.runSimulation(finalParams);
                    toast("success", `✅ Simulation completed for ${params.city}`);
                } catch (apiErr) {
                    setBackendAvailable(false);
                    toast("error", `❌ Backend connection failed. Using client-side simulation.`);
                    data = runClientSim(finalParams);
                    data._fallback = true;
                }
            } else {
                data = runClientSim(finalParams);
                data._fallback = true;
            }

            setSimulationData(data);
            api.getSimulations().then(setHistory).catch(() => { });
        } catch (err) {
            setError(err.message || "Simulation failed");
            toast("error", `❌ Simulation failed: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    }, [backendAvailable, resolveWeather, toast]);

    const replaySimulation = useCallback(async (simId) => {
        setIsLoading(true); setCurrentStep(0); setIsPlaying(false);
        try {
            const data = await api.getSimulation(simId);
            setSimulationData(data);
            // Restore live weather if it was a real-weather sim
            if (data.parameters?.real_weather_data) setLiveWeather(data.parameters.real_weather_data);
        } catch { toast("error", "Could not load simulation"); }
        finally { setIsLoading(false); }
    }, [toast]);

    const deleteSimulation = useCallback(async (simId) => {
        try {
            await api.deleteSimulation(simId);
            setHistory(h => h.filter(s => s.simulation_id !== simId));
            if (simulationData?.simulation_id === simId) setSimulationData(null);
        } catch { toast("error", "Could not delete simulation"); }
    }, [simulationData, toast]);

    const deleteAll = useCallback(async () => {
        try { await api.deleteAllSimulations(); setHistory([]); setSimulationData(null); }
        catch { }
    }, []);

    const play = useCallback(() => setIsPlaying(true), []);
    const pause = useCallback(() => setIsPlaying(false), []);
    const stepForward = useCallback(() => { setIsPlaying(false); setCurrentStep(s => Math.min(s + 1, (simulationData?.timesteps.length || 1) - 1)); }, [simulationData]);
    const stepBackward = useCallback(() => { setIsPlaying(false); setCurrentStep(s => Math.max(s - 1, 0)); }, []);
    const seekTo = useCallback((step) => { setIsPlaying(false); setCurrentStep(step); }, []);

    return {
        simulationData, history, isLoading, error, setError,
        isPlaying, play, pause,
        currentStep, seekTo, stepForward, stepBackward,
        playbackSpeed, setPlaybackSpeed,
        runSimulation, replaySimulation, deleteSimulation, deleteAll,
        backendAvailable, liveWeather,
        totalSteps: simulationData?.timesteps.length || 0,
        currentGrid: simulationData?.timesteps[currentStep]?.grid || null,
    };
}
