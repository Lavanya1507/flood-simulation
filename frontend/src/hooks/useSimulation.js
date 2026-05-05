/**
 * useSimulation: central simulation state management.
 *
 * The hook prefers the backend when available and falls back to the
 * client-side engine when the backend is unreachable.
 */
import { useState, useCallback, useRef, useEffect } from "react";
import { api } from "../services/api";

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

const SURFACE_ABS = { concrete: 0.05, soil: 0.35, grass: 0.45, water_body: 0.02 };
const SURFACE_DRN = { concrete: 0.15, soil: 0.10, grass: 0.08, water_body: 0.30 };
const COMPARISON_STEP = 0.05;
const BACKEND_POLL_INTERVAL_MS = 5000;

function seededRNG(seed) {
    let state = seed;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

function buildClientGrid(size, city, absorption, drainage) {
    const rng = seededRNG(city.charCodeAt(0) * 997 + size);
    const surfaces = ["concrete", "soil", "grass", "water_body"];
    const weights = [0.55, 0.25, 0.15, 0.05];

    return Array.from({ length: size }, (_, row) =>
        Array.from({ length: size }, (_, col) => {
            const cx = col / size - 0.5;
            const cy = row / size - 0.5;
            const elevation = 10 - 8 * (1 - Math.sqrt(cx * cx + cy * cy)) + rng() * 4;
            let rv = rng();
            let acc = 0;
            let surface = surfaces[0];

            for (let index = 0; index < surfaces.length; index += 1) {
                acc += weights[index];
                if (rv < acc) {
                    surface = surfaces[index];
                    break;
                }
            }

            return {
                elevation,
                surface,
                absorption: SURFACE_ABS[surface] * (absorption / 0.15),
                drainage: SURFACE_DRN[surface] * (drainage / 0.10),
                water: 0,
            };
        })
    );
}

function clientStep(cells, rainfall, size) {
    for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
            cells[row][col].water += rainfall;
        }
    }

    for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
            const cell = cells[row][col];
            cell.water = Math.max(0, cell.water - cell.water * (cell.absorption + cell.drainage) * 0.1);
        }
    }

    const deltas = Array.from({ length: size }, () => new Float32Array(size));
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
            const cell = cells[row][col];
            if (!cell.water) continue;

            const surfaceHeight = cell.elevation + cell.water;
            let totalDiff = 0;
            const lowerNeighbors = [];

            for (const [dr, dc] of directions) {
                const nextRow = row + dr;
                const nextCol = col + dc;

                if (nextRow < 0 || nextRow >= size || nextCol < 0 || nextCol >= size) {
                    continue;
                }

                const neighbor = cells[nextRow][nextCol];
                const neighborHeight = neighbor.elevation + neighbor.water;

                if (neighborHeight < surfaceHeight) {
                    const diff = surfaceHeight - neighborHeight;
                    totalDiff += diff;
                    lowerNeighbors.push([nextRow, nextCol, diff]);
                }
            }

            if (!lowerNeighbors.length) continue;

            for (const [nextRow, nextCol, diff] of lowerNeighbors) {
                const amount = Math.min(cell.water * 0.1 * (diff / totalDiff), cell.water * 0.1);
                deltas[row][col] -= amount;
                deltas[nextRow][nextCol] += amount;
            }
        }
    }

    for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
            cells[row][col].water = Math.max(0, cells[row][col].water + deltas[row][col]);
        }
    }
}

function runClientSim(params) {
    const size = parseInt(String(params.grid_size).split("x")[0], 10);
    const cells = buildClientGrid(size, params.city, params.absorption_rate, params.drainage_rate);
    const rainfallPerMinute = params.rainfall_intensity / 60;
    const timesteps = [];
    let peakDepth = 0;
    let peakStep = 0;

    for (let step = 0; step < params.simulation_duration; step += 1) {
        clientStep(cells, rainfallPerMinute, size);

        const grid = cells.map((row) => row.map((cell) => Math.round(cell.water * 10000) / 10000));
        const flattened = grid.flat();
        const maxDepth = Math.max(...flattened);
        const avgDepth = flattened.reduce((sum, value) => sum + value, 0) / flattened.length;
        const affectedCells = flattened.filter((value) => value > 0.5).length;

        if (maxDepth > peakDepth) {
            peakDepth = maxDepth;
            peakStep = step + 1;
        }

        timesteps.push({
            step,
            grid,
            max_depth: maxDepth,
            avg_depth: avgDepth,
            affected_cells: affectedCells,
        });
    }

    const totalCells = size * size;
    const finalCells = timesteps[timesteps.length - 1]?.grid.flat() || [];
    const totalAffectedCells = finalCells.filter((value) => value > 0.5).length;
    const peakSnapshot = timesteps[peakStep - 1] || timesteps[timesteps.length - 1];

    return {
        simulation_id: `client-${Date.now()}`,
        city: params.city,
        parameters: {
            grid_size: size,
            rainfall_intensity: params.rainfall_intensity,
            simulation_duration: params.simulation_duration,
            absorption_rate: params.absorption_rate,
            drainage_rate: params.drainage_rate,
            used_real_weather: false,
        },
        timesteps,
        summary: {
            peak_flood_depth: Math.round(peakDepth * 100) / 100,
            total_affected_cells: totalAffectedCells,
            affected_percentage: Math.round((totalAffectedCells / totalCells) * 1000) / 10,
            flood_duration_steps: timesteps.filter((timestep) => timestep.max_depth > 1).length,
            avg_depth_at_peak: Math.round(((peakSnapshot?.avg_depth || 0) * 100)) / 100,
        },
        created_at: new Date().toISOString(),
        _fallback: true,
    };
}

function buildComparisonScenario(params) {
    return {
        ...params,
        absorption_rate: Math.min(1, Number(params.absorption_rate) + COMPARISON_STEP),
        drainage_rate: Math.min(1, Number(params.drainage_rate) + COMPARISON_STEP),
    };
}

function buildComparisonData(baseline, improved) {
    const baselineSummary = baseline.summary;
    const improvedSummary = improved.summary;
    const deltas = {
        peakFloodDepth: Number((improvedSummary.peak_flood_depth - baselineSummary.peak_flood_depth).toFixed(2)),
        affectedPercentage: Number((improvedSummary.affected_percentage - baselineSummary.affected_percentage).toFixed(2)),
        floodDurationSteps: improvedSummary.flood_duration_steps - baselineSummary.flood_duration_steps,
    };

    const wins = [
        deltas.peakFloodDepth < 0,
        deltas.affectedPercentage < 0,
        deltas.floodDurationSteps < 0,
    ].filter(Boolean).length;

    const losses = [
        deltas.peakFloodDepth > 0,
        deltas.affectedPercentage > 0,
        deltas.floodDurationSteps > 0,
    ].filter(Boolean).length;

    const verdict =
        wins >= 2 ? { label: "Improved resilience", color: "#22c55e" } :
            losses >= 2 ? { label: "Worse than baseline", color: "#ef4444" } :
                { label: "Mixed impact", color: "#eab308" };

    return {
        baseline,
        improved,
        improvedParameters: {
            absorption_rate: improved.parameters.absorption_rate,
            drainage_rate: improved.parameters.drainage_rate,
        },
        deltas,
        verdict,
    };
}

export function useSimulation({ addToast } = {}) {
    const [simulationData, setSimulationData] = useState(null);
    const [comparisonData, setComparisonData] = useState(null);
    const [comparisonView, setComparisonView] = useState("baseline");
    const [history, setHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);
    const [backendAvailable, setBackendAvailable] = useState(true);
    const [liveWeather, setLiveWeather] = useState(null);
    const playTimer = useRef(null);
    const backendStatusRef = useRef(true);

    const toast = useCallback((type, message) => {
        if (addToast) addToast({ type, message });
    }, [addToast]);

    const refreshHistory = useCallback(() => {
        api.getSimulations().then(setHistory).catch(() => { });
    }, []);

    const refreshBackendStatus = useCallback(async () => {
        try {
            await api.health();
            const wasOffline = !backendStatusRef.current;
            backendStatusRef.current = true;
            setBackendAvailable(true);
            if (wasOffline) {
                refreshHistory();
            }
            return true;
        } catch {
            backendStatusRef.current = false;
            setBackendAvailable(false);
            return false;
        }
    }, [refreshHistory]);

    useEffect(() => {
        refreshBackendStatus();
        refreshHistory();

        const intervalId = setInterval(() => {
            refreshBackendStatus();
        }, BACKEND_POLL_INTERVAL_MS);

        return () => clearInterval(intervalId);
    }, [refreshBackendStatus, refreshHistory]);

    useEffect(() => {
        if (!isPlaying || !simulationData) return;

        const total = simulationData.timesteps.length;
        playTimer.current = setInterval(() => {
            setCurrentStep((prev) => {
                if (prev >= total - 1) {
                    setIsPlaying(false);
                    clearInterval(playTimer.current);
                    return prev;
                }
                return prev + 1;
            });
        }, 1000 / playbackSpeed);

        return () => clearInterval(playTimer.current);
    }, [isPlaying, playbackSpeed, simulationData]);

    const resolveWeather = useCallback(async (city, useReal, fallbackIntensity) => {
        if (!useReal || !backendAvailable) {
            return { intensity: fallbackIntensity, weatherData: null };
        }

        try {
            const weather = await api.getWeather(city);
            setLiveWeather(weather);

            if (weather.api_status === "success" && weather.is_raining) {
                const live = weather.rainfall_1h;
                toast("success", `Using live rainfall: ${live.toFixed(1)} mm/hr for ${city}`);
                return { intensity: live, weatherData: weather };
            }

            if (weather.api_status === "success") {
                const preset = CITY_PRESETS[city]?.avg_rainfall || fallbackIntensity;
                toast("warn", `No rain in ${city} right now. Using preset: ${preset} mm/hr`);
                return { intensity: preset, weatherData: weather };
            }

            toast("error", `Weather API error for ${city}. Using preset data.`);
            return { intensity: fallbackIntensity, weatherData: null };
        } catch {
            toast("error", "Weather API unavailable. Using preset data.");
            return { intensity: fallbackIntensity, weatherData: null };
        }
    }, [backendAvailable, toast]);

    const executeSimulation = useCallback(async (scenarioParams, { temporary = false } = {}) => {
        let canUseBackend = backendAvailable;

        if (!canUseBackend) {
            canUseBackend = await refreshBackendStatus();
        }

        if (canUseBackend) {
            try {
                const result = await api.runSimulation(scenarioParams);
                backendStatusRef.current = true;
                setBackendAvailable(true);
                if (temporary) {
                    await api.deleteSimulation(result.simulation_id).catch(() => { });
                }
                return result;
            } catch {
                backendStatusRef.current = false;
                setBackendAvailable(false);
                toast("error", "Backend connection failed. Using client-side simulation.");
            }
        }

        const fallback = runClientSim(scenarioParams);
        fallback._fallback = true;
        return fallback;
    }, [backendAvailable, refreshBackendStatus, toast]);

    const runSimulation = useCallback(async (params) => {
        setIsLoading(true);
        setError(null);
        setIsPlaying(false);
        setCurrentStep(0);
        setLiveWeather(null);
        setComparisonData(null);
        setComparisonView("baseline");

        try {
            const { intensity } = await resolveWeather(
                params.city,
                params.use_real_weather,
                params.rainfall_intensity
            );

            const finalParams = { ...params, rainfall_intensity: intensity };
            const compareEnabled = Boolean(finalParams.compare_scenario);
            const baselineParams = { ...finalParams };
            delete baselineParams.compare_scenario;

            const data = await executeSimulation(baselineParams);
            setSimulationData(data);

            if (compareEnabled) {
                const improvedParams = buildComparisonScenario(baselineParams);
                const improvedResult = await executeSimulation(improvedParams, { temporary: true });
                setComparisonData(buildComparisonData(data, improvedResult));

                if (data._fallback || improvedResult._fallback) {
                    toast("warn", "Offline comparison ran in the browser only. Results were not saved to history.");
                } else {
                    toast("success", `Compared baseline vs improved drainage and absorption for ${params.city}`);
                }
            } else if (data._fallback) {
                toast("warn", "Offline simulation ran in the browser only. It was not saved to history.");
            } else {
                toast("success", `Simulation completed for ${params.city}`);
            }

            refreshHistory();
        } catch (err) {
            setError(err.message || "Simulation failed");
            toast("error", `Simulation failed: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    }, [executeSimulation, refreshHistory, resolveWeather, toast]);

    const replaySimulation = useCallback(async (simId) => {
        setIsLoading(true);
        setCurrentStep(0);
        setIsPlaying(false);
        setComparisonData(null);
        setComparisonView("baseline");

        try {
            const data = await api.getSimulation(simId);
            setSimulationData(data);
            if (data.parameters?.real_weather_data) {
                setLiveWeather(data.parameters.real_weather_data);
            }
        } catch {
            toast("error", "Could not load simulation");
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    const deleteSimulation = useCallback(async (simId) => {
        try {
            await api.deleteSimulation(simId);
            setHistory((items) => items.filter((simulation) => simulation.simulation_id !== simId));
            if (simulationData?.simulation_id === simId) {
                setSimulationData(null);
            }
        } catch {
            toast("error", "Could not delete simulation");
        }
    }, [simulationData, toast]);

    const deleteAll = useCallback(async () => {
        try {
            await api.deleteAllSimulations();
            setHistory([]);
            setSimulationData(null);
        } catch {
        }
    }, []);

    const play = useCallback(() => setIsPlaying(true), []);
    const pause = useCallback(() => setIsPlaying(false), []);
    const stepForward = useCallback(() => {
        setIsPlaying(false);
        setCurrentStep((step) => Math.min(step + 1, (simulationData?.timesteps.length || 1) - 1));
    }, [simulationData]);
    const stepBackward = useCallback(() => {
        setIsPlaying(false);
        setCurrentStep((step) => Math.max(step - 1, 0));
    }, []);
    const seekTo = useCallback((step) => {
        setIsPlaying(false);
        setCurrentStep(step);
    }, []);

    return {
        simulationData,
        history,
        isLoading,
        error,
        setError,
        comparisonData,
        comparisonView,
        setComparisonView,
        isPlaying,
        play,
        pause,
        currentStep,
        seekTo,
        stepForward,
        stepBackward,
        playbackSpeed,
        setPlaybackSpeed,
        runSimulation,
        replaySimulation,
        deleteSimulation,
        deleteAll,
        backendAvailable,
        liveWeather,
        totalSteps: comparisonView === "improved" && comparisonData
            ? (comparisonData.improved.timesteps.length || 0)
            : (simulationData?.timesteps.length || 0),
        currentGrid: comparisonView === "improved" && comparisonData
            ? (comparisonData.improved.timesteps[currentStep]?.grid || null)
            : (simulationData?.timesteps[currentStep]?.grid || null),
    };
}
