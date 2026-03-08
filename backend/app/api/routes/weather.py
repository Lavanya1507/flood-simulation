"""
Weather API routes — returns real-time Indian city weather.
"""
from fastapi import APIRouter
from ...services.weather_service import get_real_weather, INDIAN_CITIES

router = APIRouter()


@router.get("/{city}")
def get_weather(city: str):
    """Get real-time weather data for a supported Indian city."""
    return get_real_weather(city)


@router.get("/")
def get_all_weather():
    """Get real-time weather for all 10 supported Indian cities."""
    return {city: get_real_weather(city) for city in INDIAN_CITIES}
