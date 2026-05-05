Place real terrain raster assets for supported cities in this folder.

For the first city integration, upload the Mumbai DEM here with this exact name:

`mumbai_dem.tif`

Expected target path:

`backend/data/terrain/mumbai_dem.tif`

Notes:
- Preferred format: GeoTIFF (`.tif`)
- The DEM should be a single-band elevation raster
- The DEM should cover Mumbai and nearby flood-relevant areas

Validation:
- Install backend dependencies
- Run `python scripts/check_dem.py` from the `backend/` directory
