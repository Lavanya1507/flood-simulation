"""
Business logic for simulation.
When use_real_weather=True, fetches live weather and overrides rainfall_intensity.
"""
import json
import logging
import uuid
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from ..engine.simulator import FloodSimulator
from ..models.simulation import SimulationModel
from ..schemas.simulation import SimulationCreate, SimulationResponse, SimulationListItem, RealWeatherData
from ..services.weather_service import get_real_weather, CITY_PRESETS

logger = logging.getLogger(__name__)


class SimulationService:

    @staticmethod
    async def run_simulation(db: AsyncSession, params: SimulationCreate) -> SimulationResponse:
        """Run simulation engine, optionally with live weather, and persist results."""
        sim_id = str(uuid.uuid4())
        rainfall = float(params.rainfall_intensity)
        real_weather: RealWeatherData | None = None

        # ── Real-weather override ──────────────────────────────────────────
        if params.use_real_weather:
            weather_data = get_real_weather(params.city)
            is_raining = weather_data.get("is_raining", False)
            live_rainfall = weather_data.get("rainfall_1h", 0.0)

            if weather_data.get("api_status") == "success":
                if is_raining and live_rainfall > 0:
                    # Use actual live rainfall
                    rainfall = float(live_rainfall)
                else:
                    # Not raining — use city preset average
                    rainfall = float(CITY_PRESETS.get(params.city, {}).get("avg_rainfall", rainfall))
            # Build the weather response object
            real_weather = RealWeatherData(
                temperature=weather_data.get("temperature"),
                feels_like=weather_data.get("feels_like"),
                humidity=weather_data.get("humidity"),
                description=weather_data.get("weather_description"),
                weather_main=weather_data.get("weather_main"),
                weather_icon=weather_data.get("weather_icon"),
                wind_speed=weather_data.get("wind_speed"),
                clouds=weather_data.get("clouds"),
                actual_rainfall=live_rainfall,
                is_raining=is_raining,
                source=weather_data.get("source", "preset"),
                message=weather_data.get("message", ""),
            )

        # ── Run engine ─────────────────────────────────────────────────────
        simulator = FloodSimulator(grid_size=params.grid_size, city=params.city, seed=42)
        result = simulator.run(
            rainfall_intensity=rainfall,
            simulation_duration=int(params.simulation_duration),
            absorption_rate=float(params.absorption_rate),
            drainage_rate=float(params.drainage_rate),
        )
        terrain_source = result.get("terrain_source", "synthetic")
        logger.info("Simulation %s for %s used terrain source: %s", sim_id, params.city, terrain_source)
        summary = result["summary"]

        # ── Persist ────────────────────────────────────────────────────────
        db_model = SimulationModel(
            id=sim_id,
            city=params.city,
            grid_size=params.grid_size,
            rainfall_intensity=rainfall,
            simulation_duration=params.simulation_duration,
            absorption_rate=params.absorption_rate,
            drainage_rate=params.drainage_rate,
            use_real_weather=params.use_real_weather,
            real_weather_data=real_weather.model_dump_json() if real_weather else None,
            peak_flood_depth=summary["peak_flood_depth"],
            total_affected_cells=summary["total_affected_cells"],
            affected_percentage=summary["affected_percentage"],
            flood_duration_steps=summary["flood_duration_steps"],
            avg_depth_at_peak=summary["avg_depth_at_peak"],
            timestep_data=json.dumps(result["timesteps"]),
            created_at=datetime.utcnow(),
        )
        db.add(db_model)
        await db.commit()
        await db.refresh(db_model)
        db_model.terrain_source = terrain_source

        return SimulationResponse.from_orm_model(db_model)

    @staticmethod
    async def get_all(db: AsyncSession):
        result = await db.execute(
            select(SimulationModel).order_by(SimulationModel.created_at.desc())
        )
        return [SimulationListItem.from_orm_model(m) for m in result.scalars().all()]

    @staticmethod
    async def get_by_id(db: AsyncSession, sim_id: str) -> SimulationResponse | None:
        result = await db.execute(
            select(SimulationModel).where(SimulationModel.id == sim_id)
        )
        model = result.scalar_one_or_none()
        return SimulationResponse.from_orm_model(model) if model else None

    @staticmethod
    async def delete_by_id(db: AsyncSession, sim_id: str) -> bool:
        result = await db.execute(
            select(SimulationModel).where(SimulationModel.id == sim_id)
        )
        model = result.scalar_one_or_none()
        if model is None:
            return False
        await db.delete(model)
        await db.commit()
        return True

    @staticmethod
    async def delete_all(db: AsyncSession):
        await db.execute(delete(SimulationModel))
        await db.commit()
