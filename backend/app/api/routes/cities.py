"""
Indian cities endpoint — returns city presets and terrain profile info.
"""
from fastapi import APIRouter
from ...engine.simulator import INDIAN_CITY_PRESETS
from ...engine.terrain import CITY_TERRAIN_PROFILES

router = APIRouter()

CITY_LIST = list(INDIAN_CITY_PRESETS.keys())


@router.get("/")
async def list_cities():
    """Return all supported Indian cities with their rainfall presets."""
    cities = []
    for city, presets in INDIAN_CITY_PRESETS.items():
        terrain = CITY_TERRAIN_PROFILES.get(city, {})
        cities.append({
            "name": city,
            "avg_rainfall": presets["avg_rainfall"],
            "monsoon_peak": presets["monsoon_peak"],
            "base_elevation": terrain.get("base_elevation", 10),
            "flood_risk": "High" if terrain.get("low_spot_count", 0) >= 6 else
                          "Medium" if terrain.get("low_spot_count", 0) >= 3 else "Low",
        })
    return cities
