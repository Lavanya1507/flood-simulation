/**
 * Mock Simulation Service
 * Generates simulation data for frontend-only demonstration.
 */

export const runMockSimulation = async (params) => {
    const {
        city,
        rainfall_intensity,
        simulation_duration,
        absorption_rate,
        drainage_rate,
        grid_size
    } = params;

    const size = parseInt(grid_size.split('x')[0]);
    const steps = simulation_duration; // 1 step per minute

    const timesteps = [];
    let currentGrid = Array(size).fill(0).map(() => Array(size).fill(0));

    // Create a simple elevation map for the city (seeded random-ish)
    const elevation = Array(size).fill(0).map((_, r) =>
        Array(size).fill(0).map((_, c) => {
            // Simple terrain: some hills and a low spot in the middle
            const distFromCenter = Math.sqrt(Math.pow(r - size / 2, 2) + Math.pow(c - size / 2, 2));
            return (Math.sin(r / 3) * Math.cos(c / 3) * 10) + (distFromCenter * 0.5);
        })
    );

    let peakDepth = 0;

    for (let t = 0; t < steps; t++) {
        const nextGrid = currentGrid.map(row => [...row]);
        let stepMaxDepth = 0;
        let stepTotalDepth = 0;
        let affectedCells = 0;

        // Simulation logic (simplified)
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                // 1. Add rainfall (mm/min)
                nextGrid[r][c] += rainfall_intensity / 60;

                // 2. Subtract absorption and drainage
                const loss = nextGrid[r][c] * ((absorption_rate / 100) / 60 + (drainage_rate / 100) / 60);
                nextGrid[r][c] = Math.max(0, nextGrid[r][c] - loss);

                // 3. Simple flow: move water to lower neighbors
                // (In mock, we just slightly bias water towards low elevation)
                const neighbors = [
                    [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]
                ].filter(([nr, nc]) => nr >= 0 && nr < size && nc >= 0 && nc < size);

                neighbors.forEach(([nr, nc]) => {
                    if (elevation[r][c] > elevation[nr][nc] && nextGrid[r][c] > 0.1) {
                        const flow = (elevation[r][c] - elevation[nr][nc]) * 0.05 * nextGrid[r][c];
                        nextGrid[r][c] -= flow;
                        nextGrid[nr][nc] += flow;
                    }
                });

                stepMaxDepth = Math.max(stepMaxDepth, nextGrid[r][c]);
                stepTotalDepth += nextGrid[r][c];
                if (nextGrid[r][c] > 10) affectedCells++;
            }
        }

        peakDepth = Math.max(peakDepth, stepMaxDepth);
        currentGrid = nextGrid;

        timesteps.push({
            step: t,
            grid: nextGrid.map(row => row.map(v => Math.round(v * 10) / 10)), // Round to 1 decimal
            max_depth: stepMaxDepth,
            avg_depth: stepTotalDepth / (size * size),
            affected_cells: affectedCells
        });
    }

    return {
        simulation_id: Math.random().toString(36).substr(2, 9),
        city,
        parameters: params,
        timesteps,
        summary: {
            peak_flood_depth: peakDepth,
            total_affected_cells: timesteps[steps - 1].affected_cells,
            affected_percentage: (timesteps[steps - 1].affected_cells / (size * size)) * 100,
            flood_duration_steps: timesteps.filter(s => s.affected_cells > 0).length,
            avg_depth_at_peak: timesteps.reduce((acc, s) => s.max_depth > acc.max ? { max: s.max_depth, avg: s.avg_depth } : acc, { max: 0, avg: 0 }).avg
        },
        created_at: new Date().toISOString()
    };
};
