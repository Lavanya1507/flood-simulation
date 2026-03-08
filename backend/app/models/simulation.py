"""
SQLAlchemy ORM model — includes real_weather_data column.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text
from ..database import Base


class SimulationModel(Base):
    __tablename__ = "simulations"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    city = Column(String, nullable=False)
    grid_size = Column(Integer, nullable=False)
    rainfall_intensity = Column(Float, nullable=False)
    simulation_duration = Column(Integer, nullable=False)
    absorption_rate = Column(Float, nullable=False)
    drainage_rate = Column(Float, nullable=False)
    use_real_weather = Column(Boolean, default=False)
    real_weather_data = Column(Text, nullable=True)      # JSON string of RealWeatherData

    # Summary stats
    peak_flood_depth = Column(Float, nullable=True)
    total_affected_cells = Column(Integer, nullable=True)
    affected_percentage = Column(Float, nullable=True)
    flood_duration_steps = Column(Integer, nullable=True)
    avg_depth_at_peak = Column(Float, nullable=True)

    # Full timestep data stored as JSON text
    timestep_data = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
