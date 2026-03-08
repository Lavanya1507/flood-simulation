"""Flood grid — Cell and FloodGrid data structures for the simulation engine."""
from dataclasses import dataclass, field
from typing import List


@dataclass
class Cell:
    """A single grid cell tracking elevation, surface type, and current water depth."""
    elevation: float
    surface_type: str
    absorption_rate: float
    drainage_rate: float
    water_depth: float = 0.0

    def snapshot_depth(self) -> float:
        return round(self.water_depth, 4)

    def reset_water(self) -> None:
        self.water_depth = 0.0


class FloodGrid:
    """2D grid of Cell objects with helper methods for snapshots and neighbor lookup."""

    def __init__(self, size: int) -> None:
        self.size = size
        self.cells: List[List[Cell]] = [
            [Cell(elevation=0.0, surface_type="concrete", absorption_rate=0.05, drainage_rate=0.15)
             for _ in range(size)]
            for _ in range(size)
        ]

    def snapshot(self) -> List[List[float]]:
        return [[cell.snapshot_depth() for cell in row] for row in self.cells]

    def reset_water(self) -> None:
        for row in self.cells:
            for cell in row:
                cell.reset_water()

    def get_neighbors(self, row: int, col: int) -> List[Cell]:
        neighbors = []
        for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            nr, nc = row + dr, col + dc
            if 0 <= nr < self.size and 0 <= nc < self.size:
                neighbors.append(self.cells[nr][nc])
        return neighbors
