"""
Helpers for building a simulation grid from a real DEM raster.
"""
from pathlib import Path
import random
from typing import Dict

from .terrain_common import build_grid_from_elevation, build_surface_list


def _import_dem_dependencies():
    try:
        import numpy as np
        import rasterio
        from rasterio.enums import Resampling
    except ImportError as exc:
        raise RuntimeError(
            "Real terrain support requires numpy and rasterio. "
            "Install backend requirements and rebuild the backend container."
        ) from exc

    return np, rasterio, Resampling


def _resolve_dem_path(dem_path: str) -> Path:
    backend_root = Path(__file__).resolve().parents[2]
    path = Path(dem_path)
    if not path.is_absolute():
        path = backend_root / path
    return path


def load_dem_as_grid(dem_path: str, grid_size: int):
    """
    Load and resample a DEM into a square grid of elevation values.
    """
    np, rasterio, Resampling = _import_dem_dependencies()
    resolved_path = _resolve_dem_path(dem_path)

    if not resolved_path.exists():
        raise FileNotFoundError(f"DEM not found: {resolved_path}")

    with rasterio.open(resolved_path) as src:
        elevation = src.read(
            1,
            out_shape=(grid_size, grid_size),
            resampling=Resampling.bilinear,
        ).astype("float32")

        nodata = src.nodata
        invalid_mask = ~np.isfinite(elevation)
        if nodata is not None:
            invalid_mask |= np.isclose(elevation, nodata)

        valid_values = elevation[~invalid_mask]
        if valid_values.size == 0:
            raise ValueError(f"DEM contains no valid elevation values: {resolved_path}")

        fill_value = float(valid_values.mean())
        elevation[invalid_mask] = fill_value

        min_elevation = float(elevation.min())
        if min_elevation <= 0:
            elevation = elevation - min_elevation + 0.1

        return elevation.tolist()


def generate_real_terrain(
    grid_size: int,
    dem_path: str,
    surface_mix: Dict[str, float],
    seed: int = 42,
    absorption_rate: float = 0.15,
    drainage_rate: float = 0.10,
):
    """
    Build a FloodGrid using a real DEM for elevation and synthetic surface labels.
    """
    rng = random.Random(seed)
    elevation_grid = load_dem_as_grid(dem_path=dem_path, grid_size=grid_size)
    surface_list = build_surface_list(grid_size, surface_mix, rng)

    return build_grid_from_elevation(
        elevation_grid=elevation_grid,
        surface_list=surface_list,
        absorption_rate=absorption_rate,
        drainage_rate=drainage_rate,
    )
