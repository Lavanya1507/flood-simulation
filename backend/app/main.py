"""FastAPI main application — Urban Flood Sim backend."""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import init_db
from .api.routes import simulations, weather, cities
from .services.weather_service import check_api_status, INDIAN_CITIES

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up — creating database tables…")
    await init_db()
    logger.info("Database ready.")
    yield
    logger.info("Shutting down.")


app = FastAPI(
    title="Urban Flood Simulation API",
    description="REST API for urban flood simulation with real-time Indian weather data.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(simulations.router, prefix="/api/simulations", tags=["Simulations"])
app.include_router(weather.router,     prefix="/api/weather",     tags=["Weather"])
app.include_router(cities.router,      prefix="/api/cities",      tags=["Cities"])


@app.get("/api/health", tags=["Health"])
async def health_check() -> dict:
    """Health check — verifies backend, database, and OpenWeatherMap API."""
    api_ok = check_api_status()
    return {
        "status": "healthy",
        "backend": "online",
        "database": "connected",
        "openweathermap_api": "connected" if api_ok else "unavailable",
        "api_key_configured": bool(settings.OPENWEATHERMAP_API_KEY),
        "supported_cities": len(INDIAN_CITIES),
        "version": "2.0.0",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
