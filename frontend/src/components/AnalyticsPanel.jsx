/**
 * AnalyticsPanel - Right sidebar.
 * Shows weather, simulation metrics, and comparison details.
 */
import React from "react";
import { getFloodRisk } from "../utils/floodRisk";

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
                <StatCard
                    icon="🌧️"
                    label="Current Rain"
                    value={weather.actual_rainfall > 0 ? weather.actual_rainfall.toFixed(1) : "None"}
                    unit={weather.actual_rainfall > 0 ? "mm/hr" : ""}
                    color="#a78bfa"
                />
            )}
            {weather.description && (
                <StatCard icon="🌤️" label="Condition" value={weather.description} color="#94a3b8" />
            )}
            {weather.wind_speed != null && (
                <StatCard icon="💨" label="Wind" value={weather.wind_speed} unit="m/s" color="#6ee7b7" />
            )}
            <div style={{ fontSize: "10px", color: "#475569", textAlign: "center", paddingTop: "4px" }}>
                - {weather.source || "OpenWeatherMap"} -
            </div>
        </div>
    );
}

function ComparisonSection({ comparisonData }) {
    if (!comparisonData) return null;

    const { baseline, improved, deltas, verdict, improvedParameters } = comparisonData;
    const baselineRisk = getFloodRisk({
        maxDepth: baseline.summary.peak_flood_depth,
        avgDepth: baseline.summary.avg_depth_at_peak,
        affectedPercentage: baseline.summary.affected_percentage,
    });
    const improvedRisk = getFloodRisk({
        maxDepth: improved.summary.peak_flood_depth,
        avgDepth: improved.summary.avg_depth_at_peak,
        affectedPercentage: improved.summary.affected_percentage,
    });

    const formatDelta = (value, unit = "") => `${value > 0 ? "+" : ""}${value}${unit}`;
    const recommendation =
        verdict.label === "Improved resilience"
            ? `Increasing absorption to ${improvedParameters.absorption_rate.toFixed(2)} and drainage to ${improvedParameters.drainage_rate.toFixed(2)} reduced the modeled flood impact for this scenario.`
            : verdict.label === "Worse than baseline"
                ? "This intervention did not improve the modeled outcome. Revisit rainfall assumptions, terrain sensitivity, or test a stronger drainage increase."
                : "The intervention helped on some metrics but not all. It is useful for tradeoff analysis, but not yet a clear recommendation.";

    return (
        <>
            <div className="divider" />
            <div className="analytics-section">
                <div className="section-title">Scenario Comparison</div>
                <div className="risk-badge" style={{ borderColor: verdict.color, color: verdict.color }}>
                    Verdict: <strong>{verdict.label}</strong>
                </div>
                <div className="comparison-grid">
                    <div className="comparison-card">
                        <div className="comparison-card-title">Baseline</div>
                        <div className="comparison-line">Risk: <strong style={{ color: baselineRisk.color }}>{baselineRisk.label}</strong></div>
                        <div className="comparison-line">Peak: <strong>{baseline.summary.peak_flood_depth.toFixed(2)} mm</strong></div>
                        <div className="comparison-line">Affected: <strong>{baseline.summary.affected_percentage.toFixed(1)}%</strong></div>
                        <div className="comparison-line">Duration: <strong>{baseline.summary.flood_duration_steps} steps</strong></div>
                    </div>
                    <div className="comparison-card">
                        <div className="comparison-card-title">Improved</div>
                        <div className="comparison-line">Risk: <strong style={{ color: improvedRisk.color }}>{improvedRisk.label}</strong></div>
                        <div className="comparison-line">Peak: <strong>{improved.summary.peak_flood_depth.toFixed(2)} mm</strong></div>
                        <div className="comparison-line">Affected: <strong>{improved.summary.affected_percentage.toFixed(1)}%</strong></div>
                        <div className="comparison-line">Duration: <strong>{improved.summary.flood_duration_steps} steps</strong></div>
                    </div>
                </div>
                <StatCard icon="🛠️" label="Improved Scenario" value={`Abs ${improvedParameters.absorption_rate.toFixed(2)} | Drain ${improvedParameters.drainage_rate.toFixed(2)}`} color="#34d399" />
                <StatCard icon="📉" label="Peak Depth Delta" value={formatDelta(deltas.peakFloodDepth, " mm")} color={deltas.peakFloodDepth <= 0 ? "#34d399" : "#f87171"} />
                <StatCard icon="🧭" label="Affected Area Delta" value={formatDelta(deltas.affectedPercentage, "%")} color={deltas.affectedPercentage <= 0 ? "#34d399" : "#f87171"} />
                <StatCard icon="⏱️" label="Flood Duration Delta" value={formatDelta(deltas.floodDurationSteps, " steps")} color={deltas.floodDurationSteps <= 0 ? "#34d399" : "#f87171"} />
                <div className="comparison-note" style={{ borderColor: verdict.color }}>
                    {recommendation}
                </div>
            </div>
        </>
    );
}

export default function AnalyticsPanel({ simulationData, currentStep, liveWeather, comparisonData }) {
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
    const totalCells = (parameters?.grid_size || 0) ** 2;
    const currentAffectedPercentage = totalCells
        ? ((ts.affected_cells || 0) / totalCells) * 100
        : 0;
    const currentRisk = getFloodRisk({
        maxDepth: ts.max_depth || 0,
        avgDepth: ts.avg_depth || 0,
        affectedPercentage: currentAffectedPercentage,
    });
    const overallRisk = getFloodRisk({
        maxDepth: summary.peak_flood_depth || 0,
        avgDepth: summary.avg_depth_at_peak || 0,
        affectedPercentage: summary.affected_percentage || 0,
    });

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

            <div className="analytics-section">
                <div className="section-title">Risk Assessment</div>
                <div className="risk-badge" style={{ borderColor: currentRisk.color, color: currentRisk.color }}>
                    Current Risk: <strong>{currentRisk.label}</strong>
                </div>
                <div className="risk-badge" style={{ borderColor: overallRisk.color, color: overallRisk.color }}>
                    Overall Risk: <strong>{overallRisk.label}</strong>
                </div>
            </div>

            <div className="divider" />

            {weatherToShow && (
                <>
                    <WeatherSection weather={weatherToShow} />
                    <div className="divider" />
                </>
            )}

            <div className="analytics-section">
                <div className="section-title">Current Step</div>
                <StatCard icon="📍" label="Max Depth Now" value={(ts.max_depth || 0).toFixed(2)} unit="mm" color="#60a5fa" />
                <StatCard icon="📉" label="Avg Depth" value={(ts.avg_depth || 0).toFixed(2)} unit="mm" color="#818cf8" />
                <StatCard icon="🔴" label="Affected Cells" value={ts.affected_cells || 0} color="#fb923c" />
            </div>

            <div className="divider" />

            <div className="analytics-section">
                <div className="section-title">Simulation Summary</div>
                <StatCard icon="🌊" label="Peak Flood Depth" value={summary.peak_flood_depth.toFixed(2)} unit="mm" color="#f87171" />
                <StatCard icon="📐" label="Affected Cells" value={`${summary.total_affected_cells} (${summary.affected_percentage}%)`} color="#fb923c" />
                <StatCard icon="⏱️" label="Flood Duration" value={summary.flood_duration_steps} unit="steps" color="#a78bfa" />
                <StatCard icon="📊" label="Avg at Peak" value={summary.avg_depth_at_peak.toFixed(2)} unit="mm" color="#34d399" />
            </div>

            <div className="divider" />

            <div className="analytics-section">
                <div className="section-title">Parameters</div>
                <StatCard icon="🏙️" label="City" value={city} />
                <StatCard
                    icon="T"
                    label="Terrain"
                    value={parameters.terrain_source === "real_dem" ? "Real DEM" : "Synthetic"}
                    color={parameters.terrain_source === "real_dem" ? "#34d399" : "#94a3b8"}
                />
                <StatCard icon="🌧️" label="Rainfall" value={parameters.rainfall_intensity} unit="mm/hr" />
                <StatCard icon="🗺️" label="Grid" value={`${parameters.grid_size}×${parameters.grid_size}`} />
                <StatCard icon="⏳" label="Duration" value={parameters.simulation_duration} unit="min" />
                {parameters.used_real_weather && (
                    <StatCard icon="📡" label="Weather" value="Live data" color="#60a5fa" />
                )}
            </div>

            <ComparisonSection comparisonData={comparisonData} />
        </aside>
    );
}
