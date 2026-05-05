"""
Shared terrain helpers used by both synthetic and DEM-backed terrain builders.
"""
import random
from typing import Dict, List

from .grid import Cell, FloodGrid

SURFACE_PROPERTIES: Dict[str, Dict[str, float]] = {
    "concrete": {"absorption": 0.05, "drainage": 0.15},
    "soil": {"absorption": 0.35, "drainage": 0.10},
    "grass": {"absorption": 0.45, "drainage": 0.08},
    "water_body": {"absorption": 0.02, "drainage": 0.30},
}


def build_surface_list(
    grid_size: int,
    surface_mix: Dict[str, float],
    rng: random.Random,
) -> List[str]:
    """Create a shuffled per-cell surface list for a grid."""
    surface_list: List[str] = []
    total_cells = grid_size * grid_size

    for surface_type, fraction in surface_mix.items():
        count = round(fraction * total_cells)
        surface_list.extend([surface_type] * count)

    while len(surface_list) < total_cells:
        surface_list.append("concrete")

    surface_list = surface_list[:total_cells]
    rng.shuffle(surface_list)
    return surface_list


def build_grid_from_elevation(
    elevation_grid: List[List[float]],
    surface_list: List[str],
    absorption_rate: float,
    drainage_rate: float,
) -> FloodGrid:
    """Convert elevation values plus surface labels into the simulator grid."""
    grid_size = len(elevation_grid)
    grid = FloodGrid(size=grid_size)
    surface_index = 0

    for row in range(grid_size):
        for col in range(grid_size):
            surface_type = surface_list[surface_index]
            surface_index += 1
            props = SURFACE_PROPERTIES[surface_type]
            grid.cells[row][col] = Cell(
                elevation=float(elevation_grid[row][col]),
                surface_type=surface_type,
                absorption_rate=props["absorption"] * (absorption_rate / 0.15),
                drainage_rate=props["drainage"] * (drainage_rate / 0.10),
                water_depth=0.0,
            )

    return grid
