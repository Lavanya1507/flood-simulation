"""
Indian city terrain profiles and elevation/surface grid generation.
Uses seeded noise for reproducible terrain so the same city + seed
always produces the same elevation map.
"""
import random
import math
from typing import List, Dict, Any

from .grid import FloodGrid, Cell

SURFACE_PROPERTIES: Dict[str, Dict[str, float]] = {
    "concrete":   {"absorption": 0.05, "drainage": 0.15},
    "soil":       {"absorption": 0.35, "drainage": 0.10},
    "grass":      {"absorption": 0.45, "drainage": 0.08},
    "water_body": {"absorption": 0.02, "drainage": 0.30},
}

CITY_TERRAIN_PROFILES: Dict[str, Dict[str, Any]] = {
    "Mumbai": {
        "base_elevation": 5,
        "elevation_variance": 8,
        "low_spot_count": 6,
        "surface_mix": {"concrete": 0.60, "soil": 0.20, "grass": 0.15, "water_body": 0.05},
    },
    "Delhi": {
        "base_elevation": 20,
        "elevation_variance": 12,
        "low_spot_count": 3,
        "surface_mix": {"concrete": 0.65, "soil": 0.20, "grass": 0.10, "water_body": 0.05},
    },
    "Chennai": {
        "base_elevation": 3,
        "elevation_variance": 5,
        "low_spot_count": 8,
        "surface_mix": {"concrete": 0.50, "soil": 0.25, "grass": 0.15, "water_body": 0.10},
    },
    "Kolkata": {
        "base_elevation": 6,
        "elevation_variance": 4,
        "low_spot_count": 7,
        "surface_mix": {"concrete": 0.55, "soil": 0.20, "grass": 0.15, "water_body": 0.10},
    },
    "Bengaluru": {
        "base_elevation": 30,
        "elevation_variance": 15,
        "low_spot_count": 2,
        "surface_mix": {"concrete": 0.50, "soil": 0.25, "grass": 0.20, "water_body": 0.05},
    },
    "Hyderabad": {
        "base_elevation": 25,
        "elevation_variance": 10,
        "low_spot_count": 3,
        "surface_mix": {"concrete": 0.55, "soil": 0.25, "grass": 0.15, "water_body": 0.05},
    },
    "Jaipur": {
        "base_elevation": 35,
        "elevation_variance": 12,
        "low_spot_count": 2,
        "surface_mix": {"concrete": 0.45, "soil": 0.35, "grass": 0.15, "water_body": 0.05},
    },
    "Ahmedabad": {
        "base_elevation": 15,
        "elevation_variance": 8,
        "low_spot_count": 4,
        "surface_mix": {"concrete": 0.55, "soil": 0.25, "grass": 0.15, "water_body": 0.05},
    },
    "Pune": {
        "base_elevation": 28,
        "elevation_variance": 20,
        "low_spot_count": 3,
        "surface_mix": {"concrete": 0.50, "soil": 0.20, "grass": 0.25, "water_body": 0.05},
    },
    "Lucknow": {
        "base_elevation": 18,
        "elevation_variance": 6,
        "low_spot_count": 4,
        "surface_mix": {"concrete": 0.50, "soil": 0.30, "grass": 0.15, "water_body": 0.05},
    },
}


def generate_terrain(
    grid_size: int,
    city: str,
    seed: int = 42,
    absorption_rate: float = 0.15,
    drainage_rate: float = 0.10,
) -> FloodGrid:
    """
    Generate a FloodGrid with city-appropriate elevation and surface types.
    Uses Gaussian depression wells at random low spots to create natural flood basins.
    """
    rng = random.Random(seed)
    profile = CITY_TERRAIN_PROFILES.get(city, CITY_TERRAIN_PROFILES["Mumbai"])

    base_elev = profile["base_elevation"]
    variance = profile["elevation_variance"]
    low_spot_count = profile["low_spot_count"]
    surface_mix = profile["surface_mix"]

    low_spots = [
        (rng.uniform(0, grid_size - 1), rng.uniform(0, grid_size - 1))
        for _ in range(low_spot_count)
    ]

    elevation_grid: List[List[float]] = []
    for r in range(grid_size):
        row_elevs = []
        for c in range(grid_size):
            elev = base_elev + rng.uniform(-variance * 0.5, variance * 0.5)
            for lr, lc in low_spots:
                dist = math.sqrt((r - lr) ** 2 + (c - lc) ** 2)
                sigma = grid_size * 0.15
                elev -= variance * 0.6 * math.exp(-(dist ** 2) / (2 * sigma ** 2))
            row_elevs.append(max(0.1, elev))
        elevation_grid.append(row_elevs)

    surface_list: List[str] = []
    total_cells = grid_size * grid_size
    for surf_type, fraction in surface_mix.items():
        count = round(fraction * total_cells)
        surface_list.extend([surf_type] * count)
    while len(surface_list) < total_cells:
        surface_list.append("concrete")
    surface_list = surface_list[:total_cells]
    rng.shuffle(surface_list)

    grid = FloodGrid(size=grid_size)
    surf_idx = 0
    for r in range(grid_size):
        for c in range(grid_size):
            surf = surface_list[surf_idx]
            surf_idx += 1
            props = SURFACE_PROPERTIES[surf]
            grid.cells[r][c] = Cell(
                elevation=elevation_grid[r][c],
                surface_type=surf,
                absorption_rate=props["absorption"] * (absorption_rate / 0.15),
                drainage_rate=props["drainage"] * (drainage_rate / 0.10),
                water_depth=0.0,
            )
    return grid
