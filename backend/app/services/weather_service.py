"""
Real-time weather service using OpenWeatherMap API.
Indian cities only. Falls back gracefully if API fails.
"""
import requests
from ..config import get_settings

settings = get_settings()
API_KEY = settings.OPENWEATHERMAP_API_KEY
BASE_URL = "https://api.openweathermap.org/data/2.5/weather"

# Lat/Lon for 10 Indian cities
INDIAN_CITIES = {
    "Mumbai":    {"lat": 19.0760, "lon": 72.8777},
    "Delhi":     {"lat": 28.6139, "lon": 77.2090},
    "Chennai":   {"lat": 13.0827, "lon": 80.2707},
    "Kolkata":   {"lat": 22.5726, "lon": 88.3639},
    "Bengaluru": {"lat": 12.9716, "lon": 77.5946},
    "Hyderabad": {"lat": 17.3850, "lon": 78.4867},
    "Jaipur":    {"lat": 26.9124, "lon": 75.7873},
    "Ahmedabad": {"lat": 23.0225, "lon": 72.5714},
    "Pune":      {"lat": 18.5204, "lon": 73.8567},
    "Lucknow":   {"lat": 26.8467, "lon": 80.9462},
}

# City rainfall presets (mm/hr) — used when no live rain
CITY_PRESETS = {
    "Mumbai":    {"avg_rainfall": 65, "monsoon_peak": 95},
    "Chennai":   {"avg_rainfall": 55, "monsoon_peak": 85},
    "Kolkata":   {"avg_rainfall": 50, "monsoon_peak": 75},
    "Delhi":     {"avg_rainfall": 35, "monsoon_peak": 60},
    "Bengaluru": {"avg_rainfall": 40, "monsoon_peak": 65},
    "Hyderabad": {"avg_rainfall": 38, "monsoon_peak": 60},
    "Jaipur":    {"avg_rainfall": 25, "monsoon_peak": 45},
    "Ahmedabad": {"avg_rainfall": 30, "monsoon_peak": 50},
    "Pune":      {"avg_rainfall": 45, "monsoon_peak": 70},
    "Lucknow":   {"avg_rainfall": 32, "monsoon_peak": 55},
}


def get_real_weather(city: str) -> dict:
    """
    Fetch live weather data from OpenWeatherMap for an Indian city.
    Always returns a complete dict; falls back gracefully on API errors.
    """
    coords = INDIAN_CITIES.get(city)
    preset = CITY_PRESETS.get(city, {"avg_rainfall": 40, "monsoon_peak": 65})

    if not coords:
        return {
            "city": city,
            "error": f"City '{city}' not supported",
            "is_raining": False,
            "rainfall_1h": 0.0,
            "rainfall_intensity": preset["avg_rainfall"],
            "api_status": "error",
            "message": f"⚠️ City not found. Using preset: {preset['avg_rainfall']} mm/hr",
        }

    try:
        resp = requests.get(
            BASE_URL,
            params={"lat": coords["lat"], "lon": coords["lon"], "appid": API_KEY, "units": "metric"},
            timeout=8,
        )
        resp.raise_for_status()
        data = resp.json()

        # OpenWeatherMap returns rain in mm per 1h or 3h
        rain_data = data.get("rain", {})
        rainfall_1h = rain_data.get("1h", rain_data.get("3h", 0.0))
        is_raining = rainfall_1h > 0

        # Convert 1h accumulation → mm/hr equivalent
        effective_intensity = rainfall_1h if is_raining else None

        message = (
            f"🌧️ Live: {rainfall_1h:.1f} mm/hr rain in {city}"
            if is_raining
            else f"☀️ No rain currently in {city}. Preset ({preset['avg_rainfall']} mm/hr) will be used."
        )

        return {
            "city": city,
            "country": "India",
            "temperature": round(data["main"]["temp"], 1),
            "feels_like": round(data["main"]["feels_like"], 1),
            "humidity": data["main"]["humidity"],
            "pressure": data["main"]["pressure"],
            "weather_main": data["weather"][0]["main"],
            "weather_description": data["weather"][0]["description"],
            "weather_icon": data["weather"][0]["icon"],
            "wind_speed": data["wind"]["speed"],
            "wind_deg": data["wind"].get("deg", 0),
            "clouds": data["clouds"]["all"],
            "visibility": data.get("visibility", 10000),
            "rainfall_1h": rainfall_1h,
            "rainfall_intensity": effective_intensity,   # None if not raining
            "preset_avg": preset["avg_rainfall"],
            "is_raining": is_raining,
            "coordinates": coords,
            "message": message,
            "source": "OpenWeatherMap Real-Time API",
            "api_status": "success",
        }

    except requests.exceptions.RequestException as exc:
        return {
            "city": city,
            "error": str(exc),
            "is_raining": False,
            "rainfall_1h": 0.0,
            "rainfall_intensity": None,
            "preset_avg": preset["avg_rainfall"],
            "api_status": "error",
            "message": f"⚠️ Weather API unavailable for {city}. Using preset: {preset['avg_rainfall']} mm/hr",
        }


def check_api_status() -> bool:
    """Quick test call to verify the API key works."""
    try:
        resp = requests.get(
            BASE_URL,
            params={"lat": 19.0760, "lon": 72.8777, "appid": API_KEY, "units": "metric"},
            timeout=5,
        )
        return resp.status_code == 200
    except Exception:
        return False
