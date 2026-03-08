/**
 * ColorLegend — small legend overlaid on the heatmap.
 */
import React from "react";
import { LEGEND_STOPS } from "../utils/colorScale";

export default function ColorLegend() {
    return (
        <div style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "rgba(10, 22, 40, 0.88)",
            border: "1px solid #334155",
            borderRadius: "8px",
            padding: "8px 12px",
            zIndex: 10,
            minWidth: "130px",
        }}>
            <div style={{ color: "#94a3b8", fontSize: "10px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>
                Water Depth
            </div>
            {LEGEND_STOPS.map(stop => (
                <div key={stop.label} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
                    <div style={{
                        width: "14px", height: "14px", borderRadius: "3px",
                        background: stop.color,
                        border: stop.border !== "transparent" ? `1px solid ${stop.border}` : "1px solid #334155",
                        flexShrink: 0,
                    }} />
                    <span style={{ color: "#cbd5e1", fontSize: "11px", flex: 1 }}>{stop.range}</span>
                    <span style={{ color: "#64748b", fontSize: "10px" }}>{stop.label}</span>
                </div>
            ))}
        </div>
    );
}
