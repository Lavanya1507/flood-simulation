"""
Application configuration - loads from .env with safe defaults.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "Urban Flood Simulation API"
    DATABASE_URL: str = "sqlite:///./flood_sim.db"
    OPENWEATHERMAP_API_KEY: str = ""
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
