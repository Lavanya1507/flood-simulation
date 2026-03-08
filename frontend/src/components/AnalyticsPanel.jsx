/**
 * AnalyticsPanel — Right sidebar.
 * New: Shows "LIVE WEATHER" section when real weather data is available.
 */
import React from "react";

function StatCard({ icon, label, value, unit = "", color = "#60a5fa" }) {
    return (
        <div className="stat-card">
            <div className="stat-icon">{icon}</div>
            <div className="stat-body">
                <div className="stat-label">{label}</div>
                <div className="stat-value" style={{ color }}>
                    {value}{unit && <span className="stat-unit"> {unit}</span>}
                </div>
            </div>
        </div>
    );
}

function WeatherSection({ weather }) {
    if (!weather) return null;
    const isLive = weather.source && weather.source !== "preset";
    return (
        <div className="analytics-section">
            <div className="section-title" style={{ color: "#60a5fa" }}>
                📡 {isLive ? "Live Weather" : "Weather Data"}
            </div>
            {weather.temperature != null && (
                <StatCard icon="🌡️" label="Temperature" value={`${weather.temperature}`} unit="°C" color="#fb923c" />
            )}
            {weather.humidity != null && (
                <StatCard icon="💧" label="Humidity" value={`${weather.humidity}`} unit="%" color="#38bdf8" />
            )}
            {weather.actual_rainfall != null && (
                <StatCard icon="🌧️" label="Current Rain" value={weather.actual_rainfall > 0 ? weather.actual_rainfall.toFixed(1) : "None"} unit={weather.actual_rainfall > 0 ? "mm/hr" : ""} color="#a78bfa" />
            )}
            {weather.description && (
                <StatCard icon="🌤️" label="Condition" value={weather.description} color="#94a3b8" />
            )}
            {weather.wind_speed != null && (
                <StatCard icon="💨" label="Wind" value={weather.wind_speed} unit="m/s" color="#6ee7b7" />
            )}
            <div style={{ fontSize: "10px", color: "#475569", textAlign: "center", paddingTop: "4px" }}>
                — {weather.source || "OpenWeatherMap"} —
            </div>
        </div>
    );
}

export default function AnalyticsPanel({ simulationData, currentStep, liveWeather }) {
    if (!simulationData) {
        return (
            <aside className="analytics-panel">
                <div className="panel-header">
                    <span className="panel-icon">📊</span>
                    <h2 className="panel-title">Analytics</h2>
                </div>
                {liveWeather && <WeatherSection weather={liveWeather} />}
                {!liveWeather && (
                    <div className="no-simulation">
                        <div className="no-sim-icon">🌊</div>
                        <h3>No Active Simulation</h3>
                        <p>Configure parameters and run a simulation to see analytics.</p>
                    </div>
                )}
            </aside>
        );
    }

    const { summary, city, parameters, timesteps } = simulationData;
    const ts = timesteps[currentStep] || {};
    const risk =
        summary.affected_percentage > 50 ? { label: "Severe", color: "#ef4444" } :
            summary.affected_percentage > 25 ? { label: "High", color: "#f97316" } :
                summary.affected_percentage > 10 ? { label: "Medium", color: "#eab308" } :
                    { label: "Low", color: "#22c55e" };

    // Prefer liveWeather prop, then data embedded in simulation response
    const weatherToShow = liveWeather || parameters?.real_weather_data || null;

    return (
        <aside className="analytics-panel">
            <div className="panel-header">
                <span className="panel-icon">📊</span>
                <h2 className="panel-title">Analytics</h2>
                {simulationData._fallback && (
                    <span className="badge badge-warn" style={{ marginLeft: "auto", fontSize: "10px" }}>offline</span>
                )}
            </div>

            <div className="risk-badge" style={{ borderColor: risk.color, color: risk.color }}>
                Flood Risk: <strong>{risk.label}</strong>
            </div>

            {/* Live weather section */}
            {weatherToShow && <><WeatherSection weather={weatherToShow} /><div className="divider" /></>}

            {/* Current step */}
            <div className="analytics-section">
                <div className="section-title">Current Step</div>
                <StatCard icon="📍" label="Max Depth Now" value={(ts.max_depth || 0).toFixed(2)} unit="mm" color="#60a5fa" />
                <StatCard icon="📉" label="Avg Depth" value={(ts.avg_depth || 0).toFixed(2)} unit="mm" color="#818cf8" />
                <StatCard icon="🔴" label="Affected Cells" value={ts.affected_cells || 0} color="#fb923c" />
            </div>

            <div className="divider" />

            {/* Summary */}
            <div className="analytics-section">
                <div className="section-title">Simulation Summary</div>
                <StatCard icon="🌊" label="Peak Flood Depth" value={summary.peak_flood_depth.toFixed(2)} unit="mm" color="#f87171" />
                <StatCard icon="📐" label="Affected Cells" value={`${summary.total_affected_cells} (${summary.affected_percentage}%)`} color="#fb923c" />
                <StatCard icon="⏱️" label="Flood Duration" value={summary.flood_duration_steps} unit="steps" color="#a78bfa" />
                <StatCard icon="📊" label="Avg at Peak" value={summary.avg_depth_at_peak.toFixed(2)} unit="mm" color="#34d399" />
            </div>

            <div className="divider" />

            {/* Params */}
            <div className="analytics-section">
                <div className="section-title">Parameters</div>
                <StatCard icon="🏙️" label="City" value={city} />
                <StatCard icon="🌧️" label="Rainfall" value={parameters.rainfall_intensity} unit="mm/hr" />
                <StatCard icon="🗺️" label="Grid" value={`${parameters.grid_size}×${parameters.grid_size}`} />
                <StatCard icon="⏳" label="Duration" value={parameters.simulation_duration} unit="min" />
                {parameters.used_real_weather && (
                    <StatCard icon="📡" label="Weather" value="Live data" color="#60a5fa" />
                )}
            </div>
        </aside>
    );
}
