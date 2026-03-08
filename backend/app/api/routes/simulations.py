"""
REST API routes for simulations.
"""
import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...schemas.simulation import SimulationCreate, SimulationResponse, SimulationListItem
from ...services.simulation_service import SimulationService

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/", response_model=SimulationResponse, status_code=status.HTTP_201_CREATED)
async def create_simulation(params: SimulationCreate, db: AsyncSession = Depends(get_db)):
    """Run a new flood simulation and return full timestep data."""
    try:
        return await SimulationService.run_simulation(db, params)
    except Exception as exc:
        logger.exception("Error running simulation")
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(exc)}")


@router.get("/", response_model=list[SimulationListItem])
async def list_simulations(db: AsyncSession = Depends(get_db)):
    """Return all past simulations (no timestep data)."""
    return await SimulationService.get_all(db)


@router.get("/{sim_id}", response_model=SimulationResponse)
async def get_simulation(sim_id: str, db: AsyncSession = Depends(get_db)):
    """Return full simulation with timestep data."""
    sim = await SimulationService.get_by_id(db, sim_id)
    if sim is None:
        raise HTTPException(status_code=404, detail="Simulation not found")
    return sim


@router.get("/{sim_id}/summary")
async def get_simulation_summary(sim_id: str, db: AsyncSession = Depends(get_db)):
    """Return summary stats only."""
    sim = await SimulationService.get_by_id(db, sim_id)
    if sim is None:
        raise HTTPException(status_code=404, detail="Simulation not found")
    return sim.summary


@router.delete("/{sim_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_simulation(sim_id: str, db: AsyncSession = Depends(get_db)):
    deleted = await SimulationService.delete_by_id(db, sim_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Simulation not found")


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_simulations(db: AsyncSession = Depends(get_db)):
    await SimulationService.delete_all(db)
