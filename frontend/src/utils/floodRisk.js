const RISK_LEVELS = [
    { label: "Low", color: "#22c55e" },
    { label: "Moderate", color: "#eab308" },
    { label: "High", color: "#f97316" },
    { label: "Severe", color: "#ef4444" },
];

export function getFloodRisk({ maxDepth = 0, avgDepth = 0, affectedPercentage = 0 } = {}) {
    let level = 0;

    if (maxDepth >= 15 || avgDepth >= 5) {
        level = 1;
    }

    if (maxDepth >= 35 || avgDepth >= 12) {
        level = 2;
    }

    if (maxDepth >= 75 || avgDepth >= 30 || (maxDepth >= 50 && avgDepth >= 20 && affectedPercentage >= 60)) {
        level = 3;
    }

    // Widespread shallow water should influence the signal, but not dominate it.
    if (level === 0 && affectedPercentage >= 75 && avgDepth >= 3) {
        level = 1;
    }

    if (level === 1 && affectedPercentage >= 85 && avgDepth >= 10) {
        level = 2;
    }

    return RISK_LEVELS[level];
}
