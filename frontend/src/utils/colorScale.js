// Color scale: maps water depth (mm) → RGB color for Canvas rendering.
// Dry cells show dark navy; deep flooding shows red.

const COLOR_STOPS = [
    { depth: 0, rgb: [13, 17, 23] },
    { depth: 2, rgb: [10, 58, 94] },
    { depth: 5, rgb: [0, 77, 130] },
    { depth: 20, rgb: [0, 119, 182] },
    { depth: 50, rgb: [0, 180, 216] },
    { depth: 80, rgb: [247, 127, 0] },
    { depth: 120, rgb: [214, 40, 40] },
];

export function depthToRGB(depth) {
    if (depth <= 0) return COLOR_STOPS[0].rgb;
    if (depth >= COLOR_STOPS[COLOR_STOPS.length - 1].depth) {
        return COLOR_STOPS[COLOR_STOPS.length - 1].rgb;
    }
    for (let i = 0; i < COLOR_STOPS.length - 1; i++) {
        const lo = COLOR_STOPS[i];
        const hi = COLOR_STOPS[i + 1];
        if (depth >= lo.depth && depth < hi.depth) {
            const t = (depth - lo.depth) / (hi.depth - lo.depth);
            return lo.rgb.map((c, idx) => Math.round(c + t * (hi.rgb[idx] - c)));
        }
    }
    return COLOR_STOPS[0].rgb;
}

export function depthToCSS(depth, alpha = 1.0) {
    const [r, g, b] = depthToRGB(depth);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getDepthLabel(depth) {
    if (depth <= 0) return "Dry";
    if (depth < 5) return "Trace";
    if (depth < 20) return "Low";
    if (depth < 50) return "Moderate";
    if (depth < 100) return "High";
    return "Critical";
}

// Pre-built legend entries for the ColorLegend component
export const LEGEND_STOPS = [
    { range: "0 mm", label: "Dry", color: "rgb(13,17,23)", border: "#334155" },
    { range: "0–5 mm", label: "Trace", color: "rgb(10,58,94)", border: "transparent" },
    { range: "5–20 mm", label: "Low", color: "rgb(0,119,182)", border: "transparent" },
    { range: "20–50 mm", label: "Moderate", color: "rgb(0,180,216)", border: "transparent" },
    { range: "50–100 mm", label: "High", color: "rgb(247,127,0)", border: "transparent" },
    { range: ">100 mm", label: "Critical", color: "rgb(214,40,40)", border: "transparent" },
];
