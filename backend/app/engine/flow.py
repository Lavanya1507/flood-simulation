"""Water flow redistribution — moves water downhill between adjacent cells each timestep."""
from typing import List
from .grid import Cell


def apply_flow(cells: List[List[Cell]], grid_size: int) -> None:
    """
    Redistribute water from high total-head cells to lower neighbors.
    Uses a two-pass approach (accumulate deltas, then apply) to avoid order bias.
    """
    delta = [[0.0] * grid_size for _ in range(grid_size)]

    for r in range(grid_size):
        for c in range(grid_size):
            cell = cells[r][c]
            if cell.water_depth <= 0:
                continue

            src_head = cell.elevation + cell.water_depth
            total_deficit = 0.0
            lower_neighbors = []

            for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                nr, nc = r + dr, c + dc
                if 0 <= nr < grid_size and 0 <= nc < grid_size:
                    nbr_head = cells[nr][nc].elevation + cells[nr][nc].water_depth
                    if nbr_head < src_head:
                        deficit = src_head - nbr_head
                        total_deficit += deficit
                        lower_neighbors.append((nr, nc, deficit))

            if not lower_neighbors or total_deficit == 0:
                continue

            for nr, nc, deficit in lower_neighbors:
                fraction = deficit / total_deficit
                transfer = cell.water_depth * 0.10 * fraction
                delta[r][c] -= transfer
                delta[nr][nc] += transfer

    for r in range(grid_size):
        for c in range(grid_size):
            cells[r][c].water_depth = max(0.0, cells[r][c].water_depth + delta[r][c])
