"""
Pydantic schemas for simulation request and response.
Includes real_weather_data in parameters when use_real_weather is True.
"""
import json
from datetime import datetime
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field, field_validator

from ..engine.terrain import (
    REAL_TERRAIN_ASSETS,
    TERRAIN_SOURCE_REAL_DEM,
    TERRAIN_SOURCE_SYNTHETIC,
)


class SimulationCreate(BaseModel):
    city: str = "Mumbai"
    grid_size: int = Field(default=20, ge=5, le=50)
    rainfall_intensity: float = Field(default=65.0, ge=0, le=500)
    simulation_duration: int = Field(default=60, ge=1, le=360)
    absorption_rate: float = Field(default=0.15, ge=0, le=1)
    drainage_rate: float = Field(default=0.10, ge=0, le=1)
    use_real_weather: bool = False

    @field_validator("grid_size", mode="before")
    @classmethod
    def parse_grid_size(cls, v):
        """Accept both integer and '20x20' string."""
        if isinstance(v, str):
            return int(v.split("x")[0])
        return int(v)


class RealWeatherData(BaseModel):
    temperature: Optional[float] = None
    feels_like: Optional[float] = None
    humidity: Optional[int] = None
    description: Optional[str] = None
    weather_main: Optional[str] = None
    weather_icon: Optional[str] = None
    wind_speed: Optional[float] = None
    clouds: Optional[int] = None
    actual_rainfall: float = 0.0
    is_raining: bool = False
    source: str = "preset"
    message: Optional[str] = None


class SimulationParameters(BaseModel):
    grid_size: int
    rainfall_intensity: float
    simulation_duration: int
    absorption_rate: float
    drainage_rate: float
    used_real_weather: bool = False
    real_weather_data: Optional[RealWeatherData] = None
    terrain_source: str = TERRAIN_SOURCE_SYNTHETIC


class SimulationSummary(BaseModel):
    peak_flood_depth: float
    total_affected_cells: int
    affected_percentage: float
    flood_duration_steps: int
    avg_depth_at_peak: float


def _terrain_source_for_model(model) -> str:
    terrain_source = getattr(model, "terrain_source", None)
    if terrain_source:
        return terrain_source
    if getattr(model, "city", None) in REAL_TERRAIN_ASSETS:
        return TERRAIN_SOURCE_REAL_DEM
    return TERRAIN_SOURCE_SYNTHETIC


class SimulationResponse(BaseModel):
    simulation_id: str
    city: str
    parameters: SimulationParameters
    timesteps: List[dict]
    summary: SimulationSummary
    created_at: datetime

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_model(cls, model) -> "SimulationResponse":
        ts = json.loads(model.timestep_data) if model.timestep_data else []
        weather_raw = json.loads(model.real_weather_data) if model.real_weather_data else None
        weather = RealWeatherData(**weather_raw) if weather_raw else None
        terrain_source = _terrain_source_for_model(model)
        return cls(
            simulation_id=model.id,
            city=model.city,
            parameters=SimulationParameters(
                grid_size=model.grid_size,
                rainfall_intensity=model.rainfall_intensity,
                simulation_duration=model.simulation_duration,
                absorption_rate=model.absorption_rate,
                drainage_rate=model.drainage_rate,
                used_real_weather=model.use_real_weather,
                real_weather_data=weather,
                terrain_source=terrain_source,
            ),
            timesteps=ts,
            summary=SimulationSummary(
                peak_flood_depth=model.peak_flood_depth or 0,
                total_affected_cells=model.total_affected_cells or 0,
                affected_percentage=model.affected_percentage or 0,
                flood_duration_steps=model.flood_duration_steps or 0,
                avg_depth_at_peak=model.avg_depth_at_peak or 0,
            ),
            created_at=model.created_at,
        )


class SimulationListItem(BaseModel):
    simulation_id: str
    city: str
    grid_size: int
    rainfall_intensity: float
    simulation_duration: int
    peak_flood_depth: Optional[float] = None
    affected_percentage: Optional[float] = None
    used_real_weather: bool = False
    terrain_source: str = TERRAIN_SOURCE_SYNTHETIC
    created_at: datetime

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_model(cls, model) -> "SimulationListItem":
        return cls(
            simulation_id=model.id,
            city=model.city,
            grid_size=model.grid_size,
            rainfall_intensity=model.rainfall_intensity,
            simulation_duration=model.simulation_duration,
            peak_flood_depth=model.peak_flood_depth,
            affected_percentage=model.affected_percentage,
            used_real_weather=model.use_real_weather or False,
            terrain_source=_terrain_source_for_model(model),
            created_at=model.created_at,
        )
