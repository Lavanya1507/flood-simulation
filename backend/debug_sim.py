import numpy as np
import sys
import os

# Set up path to import app modules
sys.path.append(os.path.abspath('.'))

from app.engine.simulator import FloodSimulator

import asyncio
from app.database import get_db, engine
from app.models.simulation import SimulationModel
from app.schemas.simulation import SimulationCreate

async def test_full_flow():
    try:
        print("Initializing simulator...")
        sim = FloodSimulator(20, "Mumbai")
        print("Running simulator...")
        result = sim.run(
            rainfall_intensity=65.0,
            duration=60,
            absorption_rate=15.0,
            drainage_rate=10.0
        )
        print("Simulation successful!")
        
        # Mock params
        params = SimulationCreate(
            city="Mumbai",
            grid_size=20,
            rainfall_intensity=65.0,
            simulation_duration=60,
            absorption_rate=15.0,
            drainage_rate=10.0
        )
        
        print("Saving to DB...")
        from sqlalchemy.ext.asyncio import AsyncSession
        async with AsyncSession(engine) as db:
            db_simulation = SimulationModel(
                city=params.city,
                grid_size=params.grid_size,
                rainfall_intensity=params.rainfall_intensity,
                simulation_duration=params.simulation_duration,
                absorption_rate=params.absorption_rate,
                drainage_rate=params.drainage_rate,
                use_real_weather=params.use_real_weather,
                peak_flood_depth=result["summary"]["peak_flood_depth"],
                total_affected_cells=result["summary"]["total_affected_cells"],
                affected_percentage=result["summary"]["affected_percentage"],
                flood_duration_steps=result["summary"]["flood_duration_steps"],
                avg_depth_at_peak=result["summary"]["avg_depth_at_peak"],
                # timestep_data often causes issues
                timestep_data=result["timesteps"]
            )
            db.add(db_simulation)
            await db.commit()
            print("DB save successful!")
            
    except Exception as e:
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_full_flow())
