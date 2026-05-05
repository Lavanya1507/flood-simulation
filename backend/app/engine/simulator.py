"""
Core flood simulation loop.
Orchestrates: terrain generation → rainfall → absorption → drainage → flow → snapshots.
"""
from typing import Dict, Any, List
from .terrain import generate_terrain_with_metadata
from .flow import apply_flow

IMPACTED_DEPTH_THRESHOLD_MM = 20.0
FLOOD_DURATION_THRESHOLD_MM = 20.0


class FloodSimulator:
    """Runs the simulation for a given city terrain."""

    def __init__(self, grid_size: int, city: str, seed: int = 42) -> None:
        self.grid_size = grid_size
        self.city = city
        self.seed = seed
        self.grid = None
        self.terrain_source = None

    def run(
        self,
        rainfall_intensity: float,
        simulation_duration: int,
        absorption_rate: float,
        drainage_rate: float,
    ) -> Dict[str, Any]:
        """
        Run the simulation and return timestep data + summary statistics.

        Each timestep (1 minute):
          1. Add rainfall uniformly to all cells
          2. Absorb water based on surface type × absorption_rate
          3. Drain water via infrastructure × drainage_rate
          4. Redistribute water downhill via apply_flow()
          5. Record grid snapshot
        """
        # Rebuild the grid per run so absorption/drainage inputs change
        # the underlying cell properties instead of reusing default terrain values.
        self.grid, self.terrain_source = generate_terrain_with_metadata(
            grid_size=self.grid_size,
            city=self.city,
            seed=self.seed,
            absorption_rate=absorption_rate,
            drainage_rate=drainage_rate,
        )

        rainfall_per_step = rainfall_intensity / 60.0
        timesteps: List[Dict[str, Any]] = []
        n = self.grid_size
        total_cells = n * n

        peak_depth = 0.0
        peak_step = 0
        flood_duration_steps = 0

        for step in range(simulation_duration):
            # 1. Rainfall
            for r in range(n):
                for c in range(n):
                    self.grid.cells[r][c].water_depth += rainfall_per_step

            # 2. Absorption
            for r in range(n):
                for c in range(n):
                    cell = self.grid.cells[r][c]
                    absorbed = cell.water_depth * cell.absorption_rate * 0.1
                    cell.water_depth = max(0.0, cell.water_depth - absorbed)

            # 3. Drainage
            for r in range(n):
                for c in range(n):
                    cell = self.grid.cells[r][c]
                    drained = cell.water_depth * cell.drainage_rate * 0.1
                    cell.water_depth = max(0.0, cell.water_depth - drained)

            # 4. Flow
            apply_flow(self.grid.cells, n)

            # 5. Snapshot
            grid_snapshot = self.grid.snapshot()
            flat = [depth for row in grid_snapshot for depth in row]
            max_d = max(flat) if flat else 0.0
            avg_d = sum(flat) / total_cells
            affected = sum(1 for d in flat if d > IMPACTED_DEPTH_THRESHOLD_MM)

            if max_d > peak_depth:
                peak_depth = max_d
                peak_step = step

            if max_d > FLOOD_DURATION_THRESHOLD_MM:
                flood_duration_steps += 1

            timesteps.append({
                "step": step,
                "grid": grid_snapshot,
                "max_depth": round(max_d, 4),
                "avg_depth": round(avg_d, 4),
                "affected_cells": affected,
            })

        # Summary
        final_flat = [d for row in timesteps[-1]["grid"] for d in row] if timesteps else []
        total_affected = sum(1 for d in final_flat if d > IMPACTED_DEPTH_THRESHOLD_MM)
        affected_pct = round(total_affected / total_cells * 100, 2)

        peak_ts = timesteps[peak_step] if timesteps else {}
        peak_flat = [d for row in peak_ts.get("grid", []) for d in row]
        avg_at_peak = round(sum(peak_flat) / total_cells, 4) if peak_flat else 0.0

        summary = {
            "peak_flood_depth": round(peak_depth, 4),
            "total_affected_cells": total_affected,
            "affected_percentage": affected_pct,
            "flood_duration_steps": flood_duration_steps,
            "avg_depth_at_peak": avg_at_peak,
        }
        return {
            "timesteps": timesteps,
            "summary": summary,
            "terrain_source": self.terrain_source,
        }
