/**
 * ConfigPanel — Left sidebar with all simulation parameters.
 *
 * New behaviors:
 * - City change auto-updates rainfall_intensity to city preset
 * - "Use Real Weather" disables the rainfall slider
 * - Shows info tip under checkbox
 */
import React, { useState, useEffect } from "react";
import { CITY_PRESETS } from "../hooks/useSimulation";

const CITIES = Object.keys(CITY_PRESETS);
const GRID_SIZES = [10, 20, 30, 50];

function Slider({ label, name, min, max, step = 1, value, unit, onChange, disabled }) {
    return (
        <div className="param-group">
            <div className="param-label-row">
                <span className="param-label">{label}</span>
                <span className="param-value" style={{ opacity: disabled ? 0.45 : 1 }}>{typeof value === "number" ? value.toFixed(step < 1 ? 2 : 0) : value}{unit}</span>
            </div>
            <input
                type="range" min={min} max={max} step={step}
                value={value} disabled={disabled}
                onChange={e => onChange(name, Number(e.target.value))}
                className="slider"
                style={{ opacity: disabled ? 0.4 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
            />
        </div>
    );
}

export default function ConfigPanel({ onRunSimulation, isLoading, backendAvailable }) {
    const [params, setParams] = useState({
        city: "Mumbai",
        grid_size: 20,
        rainfall_intensity: CITY_PRESETS["Mumbai"].avg_rainfall,
        simulation_duration: 60,
        absorption_rate: 0.15,
        drainage_rate: 0.10,
        use_real_weather: false,
        compare_scenario: false,
    });

    // When city changes → auto-update rainfall to preset
    const handleCityChange = (newCity) => {
        const preset = CITY_PRESETS[newCity]?.avg_rainfall || 50;
        setParams(p => ({ ...p, city: newCity, rainfall_intensity: preset }));
    };

    const handleChange = (name, value) => setParams(p => ({ ...p, [name]: value }));

    const handleSubmit = (e) => {
        e.preventDefault();
        onRunSimulation({ ...params, grid_size: parseInt(params.grid_size) });
    };

    const rainfallDisabled = params.use_real_weather || isLoading;

    return (
        <aside className="config-panel">
            <div className="panel-header">
                <span className="panel-icon">⚙️</span>
                <h2 className="panel-title">Configuration</h2>
            </div>

            {!backendAvailable && (
                <div className="badge badge-warn" style={{ margin: "6px 14px" }}>
                    🔌 Offline — built-in engine
                </div>
            )}

            <form onSubmit={handleSubmit} className="config-form">
                {/* City */}
                <div className="param-group">
                    <label className="param-label">🏙️ Indian City</label>
                    <select
                        disabled={isLoading}
                        value={params.city}
                        onChange={e => handleCityChange(e.target.value)}
                        className="select-input"
                    >
                        {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                {/* Grid Size */}
                <div className="param-group">
                    <label className="param-label">🗺️ Grid Size</label>
                    <select
                        disabled={isLoading}
                        value={params.grid_size}
                        onChange={e => handleChange("grid_size", Number(e.target.value))}
                        className="select-input"
                    >
                        {GRID_SIZES.map(s => <option key={s} value={s}>{s}×{s}</option>)}
                    </select>
                </div>

                {/* Real weather toggle */}
                <div className="param-group" style={{ gap: "4px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <input
                            type="checkbox" id="realWeather"
                            checked={params.use_real_weather}
                            disabled={isLoading || !backendAvailable}
                            onChange={e => handleChange("use_real_weather", e.target.checked)}
                            style={{ cursor: !backendAvailable ? "not-allowed" : "pointer" }}
                        />
                        <label htmlFor="realWeather" className="param-label" style={{ margin: 0 }}>
                            🌐 Use Real Weather
                        </label>
                    </div>
                    <div style={{ fontSize: "10px", color: params.use_real_weather ? "#60a5fa" : "#64748b", paddingLeft: "22px" }}>
                        {!backendAvailable
                            ? "⚠️ Requires backend connection"
                            : params.use_real_weather
                                ? "📡 Live rainfall from OpenWeatherMap"
                                : "Slider controls rainfall intensity"}
                    </div>
                </div>

                <Slider
                    label="🌧️ Rainfall Intensity"
                    name="rainfall_intensity"
                    min={1} max={200}
                    value={params.rainfall_intensity}
                    unit=" mm/hr"
                    onChange={handleChange}
                    disabled={rainfallDisabled}
                />

                <Slider label="⏱️ Duration" name="simulation_duration"
                    min={10} max={180} step={5} value={params.simulation_duration} unit=" min"
                    onChange={handleChange} disabled={isLoading} />

                <Slider label="🌱 Absorption" name="absorption_rate"
                    min={0} max={1} step={0.01} value={params.absorption_rate} unit=""
                    onChange={handleChange} disabled={isLoading} />

                <Slider label="🚰 Drainage" name="drainage_rate"
                    min={0} max={1} step={0.01} value={params.drainage_rate} unit=""
                    onChange={handleChange} disabled={isLoading} />

                <div className="param-group" style={{ gap: "4px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <input
                            type="checkbox"
                            id="compareScenario"
                            checked={params.compare_scenario}
                            disabled={isLoading}
                            onChange={e => handleChange("compare_scenario", e.target.checked)}
                        />
                        <label htmlFor="compareScenario" className="param-label" style={{ margin: 0 }}>
                            📊 Compare Improvement
                        </label>
                    </div>
                    <div style={{ fontSize: "10px", color: params.compare_scenario ? "#34d399" : "#64748b", paddingLeft: "22px" }}>
                        {params.compare_scenario
                            ? "Runs a second scenario with +0.05 absorption and +0.05 drainage"
                            : "Optional side-by-side mitigation comparison"}
                    </div>
                </div>

                <button type="submit" disabled={isLoading} className="run-btn">
                    {isLoading ? <><span className="spinner" /> Simulating…</> : "▶ Run Simulation"}
                </button>
            </form>
        </aside>
    );
}
