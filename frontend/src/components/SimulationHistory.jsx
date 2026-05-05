/**
 * SimulationHistory - Bottom table with replay/delete actions.
 */
import React from "react";
import { getFloodRisk } from "../utils/floodRisk";

function formatDate(dateStr) {
    try {
        return new Date(dateStr).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });
    } catch {
        return dateStr;
    }
}

function riskColor(sim) {
    return getFloodRisk({
        maxDepth: sim.peak_flood_depth || 0,
        affectedPercentage: sim.affected_percentage || 0,
    }).color;
}

export default function SimulationHistory({ history = [], onReplay, onDelete, onDeleteAll }) {
    if (!history.length) {
        return (
            <div className="history-panel">
                <div className="panel-header">
                    <span className="panel-icon">🗂️</span>
                    <h2 className="panel-title">Simulation History</h2>
                </div>
                <p className="empty-state">No simulations yet. Run one above!</p>
            </div>
        );
    }

    return (
        <div className="history-panel">
            <div className="panel-header">
                <span className="panel-icon">🗂️</span>
                <h2 className="panel-title">Simulation History</h2>
                <button className="clear-all-btn" onClick={onDeleteAll}>Clear All</button>
            </div>
            <div className="history-scroll">
                <table className="history-table">
                    <thead>
                        <tr>
                            <th>City</th>
                            <th>Terrain</th>
                            <th>Intensity</th>
                            <th>Duration</th>
                            <th>Peak Depth</th>
                            <th>Affected %</th>
                            <th>Date/Time</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history.map((sim) => (
                            <tr key={sim.simulation_id}>
                                <td><strong>{sim.city}</strong></td>
                                <td style={{ color: sim.terrain_source === "real_dem" ? "#34d399" : "#94a3b8" }}>
                                    {sim.terrain_source === "real_dem" ? "Real DEM" : "Synthetic"}
                                </td>
                                <td>{sim.rainfall_intensity} mm/hr</td>
                                <td>{sim.simulation_duration} min</td>
                                <td style={{ color: "#60a5fa" }}>
                                    {sim.peak_flood_depth != null ? `${sim.peak_flood_depth.toFixed(1)} mm` : "-"}
                                </td>
                                <td style={{ color: riskColor(sim) }}>
                                    {sim.affected_percentage != null ? `${sim.affected_percentage.toFixed(1)}%` : "-"}
                                </td>
                                <td style={{ color: "#94a3b8" }}>{formatDate(sim.created_at)}</td>
                                <td>
                                    <div style={{ display: "flex", gap: "6px" }}>
                                        <button className="action-btn replay" onClick={() => onReplay(sim.simulation_id)}>▶ Replay</button>
                                        <button className="action-btn delete" onClick={() => onDelete(sim.simulation_id)}>🗑</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
