/**
 * HeatmapGrid — Canvas-based animated flood heatmap.
 *
 * BUG FIXES:
 * - Shows visible grid (dark cells + light borders) BEFORE any simulation
 * - Uses ResizeObserver for responsive canvas sizing
 * - Hover tooltip shows exact water depth and cell coords
 */
import React, { useRef, useEffect, useCallback, useState } from "react";
import { depthToRGB } from "../utils/colorScale";

const EMPTY_COLOR = [18, 28, 48];   // dark navy background cell
const BORDER_COLOR = "rgba(51, 65, 85, 0.8)";  // slate-700

export default function HeatmapGrid({ grid, gridSize = 20, isLoading }) {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [tooltip, setTooltip] = useState(null);
    const [cellSize, setCellSize] = useState(0);
    const currentGrid = useRef(grid);

    useEffect(() => { currentGrid.current = grid; }, [grid]);

    // Draw function
    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        const size = gridSize;
        const cs = Math.floor(Math.min(w, h) / size);

        setCellSize(cs);

        const g = currentGrid.current;
        ctx.clearRect(0, 0, w, h);

        // Background
        ctx.fillStyle = "#0a1628";
        ctx.fillRect(0, 0, w, h);

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const depth = g ? (g[r]?.[c] ?? 0) : 0;
                const [red, green, blue] = depth > 0 ? depthToRGB(depth) : EMPTY_COLOR;
                const x = c * cs;
                const y = r * cs;

                // Cell fill
                ctx.fillStyle = `rgb(${red},${green},${blue})`;
                ctx.fillRect(x + 1, y + 1, cs - 1, cs - 1);
            }
        }

        // Grid lines
        ctx.strokeStyle = BORDER_COLOR;
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= size; i++) {
            ctx.beginPath();
            ctx.moveTo(i * cs, 0);
            ctx.lineTo(i * cs, size * cs);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * cs);
            ctx.lineTo(size * cs, i * cs);
            ctx.stroke();
        }

        // Loading overlay
        if (isLoading) {
            ctx.fillStyle = "rgba(10, 22, 40, 0.7)";
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#60a5fa";
            ctx.font = "bold 18px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("Computing simulation…", w / 2, h / 2);
        }
    }, [gridSize, isLoading]);

    // ResizeObserver
    useEffect(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;
        if (!container || !canvas) return;

        const resizeObserver = new ResizeObserver(() => {
            const { width, height } = container.getBoundingClientRect();
            const size = Math.min(width, height);
            canvas.width = size;
            canvas.height = size;
            draw();
        });
        resizeObserver.observe(container);
        // Initial size
        const { width, height } = container.getBoundingClientRect();
        const size = Math.min(width, height) || 400;
        canvas.width = size;
        canvas.height = size;
        draw();
        return () => resizeObserver.disconnect();
    }, [draw]);

    // Redraw when grid changes
    useEffect(() => { draw(); }, [grid, draw]);

    // Hover handler
    const handleMouseMove = useCallback((e) => {
        const canvas = canvasRef.current;
        if (!canvas || !cellSize) return;
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const col = Math.floor(px / cellSize);
        const row = Math.floor(py / cellSize);
        if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
            const depth = currentGrid.current ? (currentGrid.current[row]?.[col] ?? 0) : 0;
            setTooltip({ x: e.clientX, y: e.clientY, row, col, depth });
        }
    }, [cellSize, gridSize]);

    const handleMouseLeave = () => setTooltip(null);

    return (
        <div ref={containerRef} style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <canvas
                ref={canvasRef}
                style={{ display: "block", imageRendering: "pixelated", maxWidth: "100%", maxHeight: "100%", borderRadius: "4px" }}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
            />
            {tooltip && (
                <div style={{
                    position: "fixed",
                    left: tooltip.x + 12,
                    top: tooltip.y - 10,
                    background: "rgba(15, 23, 42, 0.95)",
                    border: "1px solid #334155",
                    borderRadius: "6px",
                    padding: "6px 10px",
                    color: "#e2e8f0",
                    fontSize: "12px",
                    pointerEvents: "none",
                    zIndex: 1000,
                    whiteSpace: "nowrap",
                }}>
                    <div style={{ color: "#94a3b8", marginBottom: "2px" }}>Row {tooltip.row}, Col {tooltip.col}</div>
                    <div style={{ fontWeight: "bold", color: tooltip.depth > 50 ? "#f87171" : tooltip.depth > 20 ? "#fb923c" : "#60a5fa" }}>
                        {tooltip.depth.toFixed(2)} mm
                    </div>
                </div>
            )}
        </div>
    );
}
