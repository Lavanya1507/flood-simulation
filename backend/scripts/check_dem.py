"""
Validate and summarize a DEM file used by the flood simulator.

Usage:
    python scripts/check_dem.py
    python scripts/check_dem.py --path data/terrain/mumbai_dem.tif --grid-size 20
"""
from argparse import ArgumentParser
from pathlib import Path
import sys


def parse_args():
    parser = ArgumentParser(description="Inspect a DEM raster and print useful metadata.")
    parser.add_argument(
        "--path",
        default="data/terrain/mumbai_dem.tif",
        help="Path to the DEM relative to the backend directory.",
    )
    parser.add_argument(
        "--grid-size",
        type=int,
        default=20,
        help="Optional target grid size for a resampled preview.",
    )
    return parser.parse_args()


def main():
    args = parse_args()
    dem_path = (Path(__file__).resolve().parents[1] / args.path).resolve()

    try:
        import numpy as np
        import rasterio
        from rasterio.enums import Resampling
    except ImportError:
        print("Missing dependencies: install numpy and rasterio first.", file=sys.stderr)
        return 1

    if not dem_path.exists():
        print(f"DEM not found: {dem_path}", file=sys.stderr)
        return 1

    with rasterio.open(dem_path) as src:
        band = src.read(1).astype("float32")
        nodata = src.nodata
        invalid_mask = ~np.isfinite(band)
        if nodata is not None:
            invalid_mask |= np.isclose(band, nodata)

        valid = band[~invalid_mask]
        if valid.size == 0:
            print("DEM has no valid elevation values.", file=sys.stderr)
            return 1

        preview = src.read(
            1,
            out_shape=(args.grid_size, args.grid_size),
            resampling=Resampling.bilinear,
        ).astype("float32")

        print(f"Path: {dem_path}")
        print(f"CRS: {src.crs}")
        print(f"Bounds: {src.bounds}")
        print(f"Size: {src.width} x {src.height}")
        print(f"Count: {src.count}")
        print(f"DType: {src.dtypes[0]}")
        print(f"NoData: {nodata}")
        print(f"Min elevation: {float(valid.min()):.3f}")
        print(f"Max elevation: {float(valid.max()):.3f}")
        print(f"Mean elevation: {float(valid.mean()):.3f}")
        print(f"NoData cells: {int(invalid_mask.sum())} / {band.size}")
        print(f"Preview grid shape: {preview.shape[0]} x {preview.shape[1]}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
