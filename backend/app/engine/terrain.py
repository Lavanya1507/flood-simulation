"""
Indian city terrain profiles and elevation/surface grid generation.

By default, cities use the synthetic terrain generator. Cities listed in
REAL_TERRAIN_ASSETS will try to load a real DEM raster first and fall back
to the synthetic path if the asset cannot be used.
"""
import logging
import math
import random
from typing import Any, Dict, List

from .grid import FloodGrid
from .real_terrain import generate_real_terrain
from .terrain_common import build_grid_from_elevation, build_surface_list

logger = logging.getLogger(__name__)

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

REAL_TERRAIN_ASSETS: Dict[str, Dict[str, Any]] = {
    "Mumbai": {
        "dem_path": "data/terrain/mumbai_dem.tif",
        "description": "Mumbai DEM GeoTIFF",
    }
}

TERRAIN_SOURCE_SYNTHETIC = "synthetic"
TERRAIN_SOURCE_REAL_DEM = "real_dem"


def generate_synthetic_terrain(
    grid_size: int,
    city: str,
    seed: int = 42,
    absorption_rate: float = 0.15,
    drainage_rate: float = 0.10,
) -> FloodGrid:
    """
    Generate a FloodGrid with city-appropriate synthetic elevation and surface types.

    Uses Gaussian depression wells at random low spots to create flood basins.
    """
    rng = random.Random(seed)
    profile = CITY_TERRAIN_PROFILES.get(city, CITY_TERRAIN_PROFILES["Mumbai"])

    base_elevation = profile["base_elevation"]
    variance = profile["elevation_variance"]
    low_spot_count = profile["low_spot_count"]
    surface_mix = profile["surface_mix"]

    low_spots = [
        (rng.uniform(0, grid_size - 1), rng.uniform(0, grid_size - 1))
        for _ in range(low_spot_count)
    ]

    elevation_grid: List[List[float]] = []
    for row in range(grid_size):
        row_elevations = []
        for col in range(grid_size):
            elevation = base_elevation + rng.uniform(-variance * 0.5, variance * 0.5)
            for low_row, low_col in low_spots:
                distance = math.sqrt((row - low_row) ** 2 + (col - low_col) ** 2)
                sigma = grid_size * 0.15
                elevation -= variance * 0.6 * math.exp(-(distance ** 2) / (2 * sigma ** 2))
            row_elevations.append(max(0.1, elevation))
        elevation_grid.append(row_elevations)

    surface_list = build_surface_list(grid_size, surface_mix, rng)
    return build_grid_from_elevation(
        elevation_grid=elevation_grid,
        surface_list=surface_list,
        absorption_rate=absorption_rate,
        drainage_rate=drainage_rate,
    )


def generate_terrain(
    grid_size: int,
    city: str,
    seed: int = 42,
    absorption_rate: float = 0.15,
    drainage_rate: float = 0.10,
) -> FloodGrid:
    """
    Generate a FloodGrid for the requested city.

    If a real terrain asset is configured for the city, try to load it first.
    Otherwise, fall back to the synthetic generator.
    """
    grid, _ = generate_terrain_with_metadata(
        grid_size=grid_size,
        city=city,
        seed=seed,
        absorption_rate=absorption_rate,
        drainage_rate=drainage_rate,
    )
    return grid


def generate_terrain_with_metadata(
    grid_size: int,
    city: str,
    seed: int = 42,
    absorption_rate: float = 0.15,
    drainage_rate: float = 0.10,
) -> tuple[FloodGrid, str]:
    """Generate terrain and report which source was actually used."""
    profile = CITY_TERRAIN_PROFILES.get(city, CITY_TERRAIN_PROFILES["Mumbai"])
    real_asset = REAL_TERRAIN_ASSETS.get(city)

    if real_asset:
        try:
            logger.info("Using real DEM terrain for %s from %s", city, real_asset["dem_path"])
            return (
                generate_real_terrain(
                    grid_size=grid_size,
                    dem_path=real_asset["dem_path"],
                    surface_mix=profile["surface_mix"],
                    seed=seed,
                    absorption_rate=absorption_rate,
                    drainage_rate=drainage_rate,
                ),
                TERRAIN_SOURCE_REAL_DEM,
            )
        except Exception:
            logger.exception(
                "Falling back to synthetic terrain for %s because the real DEM could not be used.",
                city,
            )

    logger.info("Using synthetic terrain for %s", city)
    return (
        generate_synthetic_terrain(
            grid_size=grid_size,
            city=city,
            seed=seed,
            absorption_rate=absorption_rate,
            drainage_rate=drainage_rate,
        ),
        TERRAIN_SOURCE_SYNTHETIC,
    )
