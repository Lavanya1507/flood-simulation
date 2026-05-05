# 🌊 UrbanFlood — Urban Flood Simulation & Visualization Platform

> A full-stack platform for simulating and visualizing urban flooding in Indian cities using a grid-based computational model and real-time weather data from OpenWeatherMap.

[![Python](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-green.svg)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18+-61dafb.svg)](https://react.dev)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003b57.svg)](https://sqlite.org)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Supported Indian Cities](#supported-indian-cities)
6. [Prerequisites](#prerequisites)
7. [Installation & Setup](#installation--setup)
8. [Environment Variables](#environment-variables)
9. [Running the Application](#running-the-application)
10. [API Documentation](#api-documentation)
11. [How the Simulation Works](#how-the-simulation-works)
12. [Project Structure](#project-structure)
13. [Cloud Deployment](#cloud-deployment)
14. [Future Enhancements](#future-enhancements)
15. [Contributing](#contributing)
16. [License](#license)

---

## Overview

**UrbanFlood** is an interactive web-based platform that allows urban planners, researchers, disaster management teams, and students to simulate and visualize flood behavior in major Indian cities. The platform combines a physics-inspired grid-based simulation engine with real-time weather data from the OpenWeatherMap API to provide both educational and planning-relevant insights.

India experiences some of the world's most devastating urban floods — Mumbai's 2005 floods killed over 1,000 people; Chennai's 2015 floods caused ₹20,000 crore in damage. UrbanFlood provides an accessible, visual way to understand how rainfall intensity, terrain elevation, surface absorption, and drainage infrastructure collectively determine flood impact.

### Key Capabilities

- **Real-time simulation**: Watch cell-by-cell water accumulation animate across a configurable grid
- **City-specific terrain**: Each of 10 Indian cities has a unique elevation profile and surface composition
- **Live weather integration**: Pulls actual rainfall data from OpenWeatherMap for any of the 10 cities
- **Offline fallback**: A built-in JavaScript simulation engine runs entirely in the browser when the backend is unavailable
- **History & replay**: Every simulation is persisted in SQLite and can be replayed with full animation

---

## Features

| Feature | Description |
|---------|-------------|
| 🗺️ **Animated Heatmap** | HTML5 Canvas-based grid that animates water accumulation in real time |
| 🏙️ **10 Indian Cities** | Terrain profiles for Mumbai, Delhi, Chennai, Kolkata, Bengaluru, Hyderabad, Jaipur, Ahmedabad, Pune, Lucknow |
| 🌧️ **Real-Time Weather** | Live OpenWeatherMap data — if it's raining in Mumbai right now, the simulation uses that actual rainfall |
| 📊 **Analytics Panel** | Live and summary statistics: peak depth, affected cells, flood duration, risk level |
| ⏯️ **Playback Controls** | Play, pause, step forward/back, scrub timeline, 0.5×/1×/2×/4× speed |
| 🔌 **Offline Mode** | Full client-side JS simulation engine — works without any backend |
| 🗂️ **Simulation History** | SQLite-backed history table with replay and delete actions |
| 🎨 **Color Legend** | 6-level depth color scale from dry (dark) to critical flooding (red) |
| 📱 **Responsive Design** | Three-column desktop, stacked tablet and mobile layouts |

---

## Tech Stack

### Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| React.js | 18+ | Component-based UI framework |
| Vite | 5+ | Development server and bundler |
| HTML5 Canvas | — | High-performance heatmap rendering |
| Vanilla CSS | — | Custom dark theme with CSS Grid layout |

### Backend
| Technology | Version | Purpose |
|-----------|---------|---------|
| Python | 3.11+ | Backend runtime |
| FastAPI | 0.110+ | Async REST API framework |
| SQLAlchemy | 2.0+ | ORM with async support |
| aiosqlite | 0.19+ | Async SQLite driver |
| Pydantic | 2.6+ | Data validation and serialization |
| requests | 2.31+ | OpenWeatherMap API HTTP calls |
| Uvicorn | 0.27+ | ASGI server |

### External Services
| Service | Purpose |
|---------|---------|
| [OpenWeatherMap](https://openweathermap.org) | Real-time rainfall data for Indian cities |

---

## Architecture

```
┌─────────────────┐     HTTP / REST     ┌──────────────────────┐     HTTPS     ┌──────────────────────┐
│  React Frontend │ ◄─────────────────► │  FastAPI Backend     │ ◄───────────► │  OpenWeatherMap API  │
│  (Port 5173)    │   (Vite proxy /api) │  (Port 8000)         │               │  (Indian Cities)     │
└─────────────────┘                     └──────────┬───────────┘               └──────────────────────┘
                                                   │
                                                   ▼
                                        ┌──────────────────────┐
                                        │  SQLite Database     │
                                        │  (flood_sim.db)      │
                                        └──────────────────────┘
```

### Request Data Flow

```
User Input (ConfigPanel)
        │
        ▼
useSimulation.js hook
        │
        ├─── use_real_weather=true ──► GET /api/weather/{city}
        │                                    │
        │                             OpenWeatherMap API
        │                                    │
        │                         is_raining? YES → use live mm/hr
        │                                    NO  → use city preset
        │
        ▼
POST /api/simulations  (with rainfall_intensity)
        │
        ├─── SimulationService.run_simulation()
        │         │
        │         ├─ FloodSimulator.run()  ← terrain.py + flow.py
        │         │         │
        │         │         └─ 60 timestep loop (rain→absorb→drain→flow)
        │         │
        │         └─ Save to SQLite DB
        │
        ▼
Response: { simulation_id, timesteps[], summary{} }
        │
        ▼
HeatmapGrid animates timesteps via Canvas API
AnalyticsPanel shows summary + live weather
SimulationHistory saves entry to table
```

---

## Supported Indian Cities

| City | Base Elevation | Flood Risk | Avg Rainfall | Surface Mix |
|------|----------------|------------|--------------|-------------|
| **Mumbai** | 5 m | 🔴 High | 65 mm/hr | 60% concrete, 20% soil |
| **Chennai** | 3 m | 🔴 High | 55 mm/hr | 50% concrete, 25% soil |
| **Kolkata** | 6 m | 🔴 High | 50 mm/hr | 55% concrete, 20% soil |
| **Delhi** | 20 m | 🟡 Medium | 35 mm/hr | 65% concrete, 20% soil |
| **Hyderabad** | 25 m | 🟡 Medium | 38 mm/hr | 55% concrete, 25% soil |
| **Ahmedabad** | 15 m | 🟡 Medium | 30 mm/hr | 55% concrete, 25% soil |
| **Bengaluru** | 30 m | 🟢 Low | 40 mm/hr | 50% concrete, 25% soil |
| **Pune** | 28 m | 🟢 Low | 45 mm/hr | 50% concrete, 20% grass |
| **Lucknow** | 18 m | 🟡 Medium | 32 mm/hr | 50% concrete, 30% soil |
| **Jaipur** | 35 m | 🟢 Low | 25 mm/hr | 45% concrete, 35% soil |

---

## Prerequisites

| Requirement | Version | Download |
|-------------|---------|----------|
| Python | 3.11 or higher | [python.org](https://python.org/downloads) |
| Node.js | 18 or higher | [nodejs.org](https://nodejs.org) |
| npm | 9 or higher | Included with Node.js |
| Git | Any | [git-scm.com](https://git-scm.com) |

---

## Installation & Setup

### Windows

```powershell
# 1. Clone the repository
git clone https://github.com/nadaouarari98-del/urban-flood-sim.git
cd urban-flood-sim

# 2. Backend setup
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

# 3. Create .env file
copy .env.example .env
# Add your own OpenWeatherMap API key to enable live weather

# 4. Frontend setup (new PowerShell window)
cd ..\frontend
npm install
```

### macOS / Linux

```bash
# 1. Clone the repository
git clone https://github.com/nadaouarari98-del/urban-flood-sim.git
cd urban-flood-sim

# 2. Backend setup
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# 3. Create .env file
cp .env.example .env
# Add your own OpenWeatherMap API key if you want live weather

# 4. Frontend setup (new terminal)
cd ../frontend
npm install
```

---

## Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# OpenWeatherMap API key for real-time Indian city weather
OPENWEATHERMAP_API_KEY=your_openweathermap_api_key_here

# SQLite database file path
DATABASE_URL=sqlite:///./flood_sim.db

# Server host and port
HOST=0.0.0.0
PORT=8000
```

> **Note:** The app runs without an API key, but live weather features require `OPENWEATHERMAP_API_KEY` in `backend/.env`.

---

## Running the Application

### Start the Backend

```bash
cd backend

# With virtual environment activated:
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# OR directly:
python -m app.main
```

Verify it's running: `http://localhost:8000/api/health`

Expected response:
```json
{
  "status": "healthy",
  "backend": "online",
  "database": "connected",
  "openweathermap_api": "connected",
  "api_key_configured": true,
  "supported_cities": 10,
  "version": "2.0.0"
}
```

### Start the Frontend

```bash
cd frontend
npm run dev
```

Open your browser to: **http://localhost:5173**

> The Vite development server automatically proxies all `/api/*` requests to `localhost:8000`, eliminating any CORS issues.

---

## API Documentation

### Base URL
- **Development:** `http://localhost:8000`
- **Production:** Configure via environment variable

### Endpoints Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/simulations` | Run a new flood simulation |
| `GET` | `/api/simulations` | List all past simulations |
| `GET` | `/api/simulations/{id}` | Get full simulation with timestep data |
| `GET` | `/api/simulations/{id}/summary` | Get summary statistics only |
| `DELETE` | `/api/simulations/{id}` | Delete a single simulation |
| `DELETE` | `/api/simulations` | Delete all simulations |
| `GET` | `/api/weather/{city}` | Real-time weather for an Indian city |
| `GET` | `/api/weather` | Real-time weather for all 10 cities |
| `GET` | `/api/cities` | List cities with presets and flood risk |
| `GET` | `/api/health` | Health check with API status |

---

### POST /api/simulations

**Run a new flood simulation.**

**Request Body:**
```json
{
  "city": "Mumbai",
  "grid_size": 20,
  "rainfall_intensity": 65.0,
  "simulation_duration": 60,
  "absorption_rate": 0.15,
  "drainage_rate": 0.10,
  "use_real_weather": false
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `city` | string | Yes | Indian city name |
| `grid_size` | integer | Yes | Grid size 5–50 (e.g., 20 creates 20×20 grid) |
| `rainfall_intensity` | float | Yes | Rainfall in mm/hr (ignored if `use_real_weather=true` and raining) |
| `simulation_duration` | integer | Yes | Duration in minutes (1–360) |
| `absorption_rate` | float | Yes | Ground absorption factor (0.0–1.0) |
| `drainage_rate` | float | Yes | Drainage infrastructure factor (0.0–1.0) |
| `use_real_weather` | boolean | No | If true, fetches live rainfall from OpenWeatherMap |

**Response (201 Created):**
```json
{
  "simulation_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "city": "Mumbai",
  "parameters": {
    "grid_size": 20,
    "rainfall_intensity": 65.0,
    "simulation_duration": 60,
    "absorption_rate": 0.15,
    "drainage_rate": 0.10,
    "used_real_weather": false,
    "real_weather_data": null
  },
  "timesteps": [
    {
      "step": 0,
      "grid": [[0.0, 1.08, 1.08], [1.08, 1.08, 1.08], [1.08, 1.08, 1.08]],
      "max_depth": 1.08,
      "avg_depth": 1.04,
      "affected_cells": 8
    }
  ],
  "summary": {
    "peak_flood_depth": 52.92,
    "total_affected_cells": 400,
    "affected_percentage": 100.0,
    "flood_duration_steps": 60,
    "avg_depth_at_peak": 28.71
  },
  "created_at": "2026-03-07T21:30:00Z"
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:8000/api/simulations \
  -H "Content-Type: application/json" \
  -d '{
    "city": "Mumbai",
    "grid_size": 20,
    "rainfall_intensity": 65.0,
    "simulation_duration": 60,
    "absorption_rate": 0.15,
    "drainage_rate": 0.10,
    "use_real_weather": false
  }'
```

---

### GET /api/simulations

**List all past simulations (without heavy timestep data).**

**Response (200 OK):**
```json
[
  {
    "simulation_id": "a1b2c3d4-...",
    "city": "Mumbai",
    "grid_size": 20,
    "rainfall_intensity": 65.0,
    "simulation_duration": 60,
    "peak_flood_depth": 52.92,
    "affected_percentage": 100.0,
    "used_real_weather": false,
    "created_at": "2026-03-07T21:30:00Z"
  }
]
```

**cURL:**
```bash
curl http://localhost:8000/api/simulations
```

---

### GET /api/simulations/{id}

**Get full simulation data including all timestep grids.**

```bash
curl http://localhost:8000/api/simulations/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Error (404):**
```json
{"detail": "Simulation not found"}
```

---

### DELETE /api/simulations/{id}

**Delete a single simulation.** Returns `204 No Content`.

```bash
curl -X DELETE http://localhost:8000/api/simulations/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

---

### DELETE /api/simulations

**Delete ALL simulations.** Returns `204 No Content`.

```bash
curl -X DELETE http://localhost:8000/api/simulations
```

---

### GET /api/weather/{city}

**Get real-time weather for an Indian city from OpenWeatherMap.**

```bash
curl http://localhost:8000/api/weather/Mumbai
```

**Response (200 OK) — when raining:**
```json
{
  "city": "Mumbai",
  "country": "India",
  "temperature": 27.0,
  "feels_like": 29.6,
  "humidity": 78,
  "pressure": 1009,
  "weather_main": "Rain",
  "weather_description": "moderate rain",
  "weather_icon": "10d",
  "wind_speed": 4.2,
  "wind_deg": 220,
  "clouds": 85,
  "visibility": 5000,
  "rainfall_1h": 12.5,
  "rainfall_intensity": 12.5,
  "preset_avg": 65,
  "is_raining": true,
  "coordinates": {"lat": 19.076, "lon": 72.8777},
  "message": "🌧️ Live: 12.5 mm/hr rain in Mumbai",
  "source": "OpenWeatherMap Real-Time API",
  "api_status": "success"
}
```

**Response when not raining:**
```json
{
  "city": "Mumbai",
  "is_raining": false,
  "rainfall_1h": 0.0,
  "rainfall_intensity": null,
  "preset_avg": 65,
  "message": "☀️ No rain currently in Mumbai. Preset (65 mm/hr) will be used.",
  "api_status": "success"
}
```

---

### GET /api/cities

**List all supported Indian cities with presets and flood risk.**

```bash
curl http://localhost:8000/api/cities
```

**Response:**
```json
[
  {
    "name": "Mumbai",
    "avg_rainfall": 65,
    "monsoon_peak": 95,
    "base_elevation": 5,
    "flood_risk": "High"
  },
  {
    "name": "Jaipur",
    "avg_rainfall": 25,
    "monsoon_peak": 45,
    "base_elevation": 35,
    "flood_risk": "Low"
  }
]
```

---

### GET /api/health

**Health check verifying all subsystems including OpenWeatherMap connectivity.**

```bash
curl http://localhost:8000/api/health
```

**Response:**
```json
{
  "status": "healthy",
  "backend": "online",
  "database": "connected",
  "openweathermap_api": "connected",
  "api_key_configured": true,
  "supported_cities": 10,
  "version": "2.0.0"
}
```

---

## How the Simulation Works

### Algorithm Overview

The simulation runs a cellular automaton model where each grid cell represents a patch of urban land (~50m × 50m in a real city). Every timestep represents 1 minute of real time.

```
FOR each timestep t = 0 to simulation_duration:

  Step 1 — RAINFALL:
    For every cell:
      cell.water_depth += rainfall_intensity_mm_per_hour / 60

  Step 2 — ABSORPTION:
    For every cell:
      absorbed = cell.water_depth × cell.absorption_rate × 0.1
      cell.water_depth -= absorbed

  Step 3 — DRAINAGE:
    For every cell:
      drained = cell.water_depth × cell.drainage_rate × 0.1
      cell.water_depth -= drained

  Step 4 — FLOW (water redistribution):
    For every cell with water:
      src_head = cell.elevation + cell.water_depth
      For each of the 4 neighbors (up, down, left, right):
        nbr_head = neighbor.elevation + neighbor.water_depth
        If nbr_head < src_head:
           transfer = water_depth × 0.1 × (deficit / total_deficit)
           Move water from source to neighbor

  Step 5 — CLAMP:
    cell.water_depth = max(0, cell.water_depth)

  Step 6 — SNAPSHOT:
    Record full 2D grid of water depths for this timestep
```

### Surface Types

| Surface | Absorption Rate | Drainage Rate | Flood Behavior |
|---------|----------------|---------------|----------------|
| Concrete | 5% | 15% | High runoff, pools quickly |
| Soil | 35% | 10% | Moderate absorption |
| Grass | 45% | 8% | Best natural absorption |
| Water body | 2% | 30% | Acts as a drain |

### Color Mapping

| Water Depth | Color | Hex | Severity |
|-------------|-------|-----|----------|
| 0 mm | Very Dark Navy | `#0d1117` | Dry — no water |
| 0–5 mm | Deep Blue | `#0a3a5e` | Trace moisture |
| 5–20 mm | Blue | `#0077b6` | Low flooding (puddles) |
| 20–50 mm | Cyan | `#00b4d8` | Moderate flooding |
| 50–100 mm | Orange | `#f77f00` | High flooding |
| >100 mm | Red | `#d62828` | Critical — dangerous |

---

## Project Structure

```
urban-flood-sim/
├── README.md                           ← This file
├── .gitignore                          ← Python & Node ignores
├── LICENSE                             ← MIT License
│
├── docs/
│   ├── TECHNICAL_DOCUMENTATION.md      ← Full technical reference
│   ├── USER_MANUAL.md                  ← Guide for end users
│   ├── API_REFERENCE.md                ← Developer API docs
│   ├── DEPLOYMENT_GUIDE.md             ← Local + cloud deployment
│   ├── ARCHITECTURE.md                 ← System design and decisions
│   ├── TESTING_GUIDE.md                ← Manual + automated testing
│   ├── CHANGELOG.md                    ← Version history
│   └── CONTRIBUTING.md                 ← Contribution guidelines
│
├── frontend/
│   ├── index.html                      ← HTML entry point
│   ├── vite.config.js                  ← Vite config with /api proxy
│   ├── package.json                    ← Node dependencies
│   └── src/
│       ├── main.jsx                    ← React entry point
│       ├── App.jsx                     ← Root component + toast wiring
│       ├── App.css                     ← Global dark theme + CSS Grid
│       ├── components/
│       │   ├── HeatmapGrid.jsx         ← Canvas heatmap (core visualizer)
│       │   ├── ConfigPanel.jsx         ← Left sidebar controls
│       │   ├── PlaybackControls.jsx    ← Play/pause/speed/scrub
│       │   ├── AnalyticsPanel.jsx      ← Right sidebar + live weather
│       │   ├── SimulationHistory.jsx   ← Bottom history table
│       │   ├── ColorLegend.jsx         ← Depth color scale
│       │   └── ToastContainer.jsx      ← Toast notification overlay
│       ├── hooks/
│       │   ├── useSimulation.js        ← Core state + API + fallback engine
│       │   └── useToasts.js            ← Toast state management
│       ├── services/
│       │   └── api.js                  ← All backend API calls
│       └── utils/
│           └── colorScale.js           ← Depth-to-RGB color mapping
│
└── backend/
    ├── requirements.txt                ← Python dependencies
    ├── .env                            ← Environment variables (not committed)
    ├── .env.example                    ← Template for .env
    └── app/
        ├── __init__.py
        ├── main.py                     ← FastAPI entry + CORS + lifespan
        ├── config.py                   ← Settings with pydantic-settings
        ├── database.py                 ← Async SQLAlchemy setup
        ├── models/
        │   ├── __init__.py
        │   └── simulation.py           ← SQLAlchemy ORM model
        ├── schemas/
        │   ├── __init__.py
        │   └── simulation.py           ← Pydantic request/response schemas
        ├── engine/
        │   ├── __init__.py
        │   ├── simulator.py            ← Core simulation loop
        │   ├── grid.py                 ← Cell + FloodGrid models
        │   ├── terrain.py              ← Indian city terrain generation
        │   └── flow.py                 ← Water redistribution algorithm
        ├── services/
        │   ├── __init__.py
        │   ├── simulation_service.py   ← Business logic + DB persistence
        │   └── weather_service.py      ← OpenWeatherMap integration
        └── api/
            ├── __init__.py
            └── routes/
                ├── __init__.py
                ├── simulations.py      ← CRUD simulation endpoints
                ├── weather.py          ← Weather endpoints
                └── cities.py          ← City presets endpoint
```

---

## Cloud Deployment

### Frontend → Vercel (Free)

```bash
# Option A: GitHub integration (recommended)
# 1. Push to GitHub
# 2. Visit vercel.com → Import project
# 3. Set Root Directory: frontend
# 4. Deploy

# Option B: Vercel CLI
npm install -g vercel
cd frontend
vercel deploy
```

### Backend → Render 

1. Visit [render.com](https://render.com) → New Web Service
2. Connect your GitHub repository
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port 10000`
4. Add environment variable: `OPENWEATHERMAP_API_KEY=your_openweathermap_api_key_here`
5. Deploy → Get URL like `https://urban-flood-sim-api.onrender.com`

---

## Future Enhancements

| Enhancement | Priority | Description |
|-------------|----------|-------------|
| 3D visualization | Medium | Three.js isometric view of flood elevation |
| 50+ Indian cities | High | Expand city coverage to all tier-2 cities |
| Drainage network | High | Model actual drainage infrastructure per city |
| Historical overlay | Medium | Compare simulation against documented flood events |
| Mobile app | Low | React Native companion app |
| Multi-language | Medium | Hindi, Tamil, Bengali, Marathi localization |
| PDF export | Low | Download simulation report |
| ML prediction | High | Train model on historical data for early warning |
| GIS integration | Medium | Import real city terrain from satellite data |

---

## Contributing

1. **Fork** the repository on GitHub
2. **Create** a feature branch: `git checkout -b feature/add-new-city`
3. **Commit** changes with clear messages: `git commit -m "feat: add Nashik city terrain profile"`
4. **Push** to your fork: `git push origin feature/add-new-city`
5. **Open a Pull Request** with a clear description

### Code Style
- Python: PEP 8, `black` formatter, type hints on all functions
- JavaScript: Prettier, JSDoc on all functions and components
- Commit messages: [Conventional Commits](https://conventionalcommits.org)

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) for detailed guidelines.

---

---

## References

- OpenWeatherMap API: https://openweathermap.org/api
- FastAPI Documentation: https://fastapi.tiangolo.com
- React Documentation: https://react.dev
- National Disaster Management Authority India: https://ndma.gov.in
- IMD Rainfall Data: https://imd.gov.in
- SQLAlchemy Async: https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html

