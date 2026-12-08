# AI-Powered Dynamic Crime Risk Assessment and Safe Route Recommendation System for Bengaluru

A premium, GIS-powered major project application built with React (Vite) and Python (FastAPI). The system calculates dynamic, segment-by-segment travel risks across Bengaluru utilizing derived spatial risk proxies, temporal parameters, and environmental (weather) signals.

---

## Folder Structure

```
SheSecure/
├── data/                                 # Datasets & DB storage
│   ├── Bengaluru_Master_Dataset_2023.csv  # 135 police station coordinates & risk rates
│   └── shesecure.db                      # Local SQLite database
├── backend/                              # Python FastAPI backend
│   ├── venv/                             # Virtual environment
│   ├── models/                           # DB schema models
│   ├── services/
│   │   ├── safety_engine.py              # Segment risk math & route utility engine
│   │   └── clustering.py                 # DBSCAN spatial clustering
│   ├── utils/
│   │   └── db.py                         # SQLite controller
│   ├── requirements.txt                  # Python dependencies
│   └── main.py                           # Main server app
├── client/                               # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── RoutePredictor.jsx        # Routing query form with priority weights
│   │   │   ├── SafetyMap.jsx             # Google Maps with segmented polylines & popup details
│   │   │   └── Methodology.jsx           # Scientific limitations & DB metadata
│   │   └── services/
│   │       └── api.js                    # Base axios connectors pointing to port 8000
│   └── package.json                      # Node packages
├── package.json                          # Root dev control package
└── README.md                             # Running documentation
```

---

## Setup & Run Instructions (Windows)

### Prerequisites
- Python (3.10+) installed.
- Node.js (18+) installed.

### Step 1: Install Dependencies
From the root project directory, run:
```powershell
# Installs concurrently in the root and setup npm packages
npm install
npm run install-all
```

### Step 2: Configure Environment Variables
Update the `.env` file located in `server/.env` (or copy it to the root/client if needed):
```env
GOOGLE_MAPS_API_KEY=AIzaSyCuPSPNoM9EFFVEfJt11ykFrUro1ZwhHhU
```

### Step 3: Run the Application
Start both the FastAPI backend (port 8000) and React dev server (port 5173) concurrently:
```powershell
npm start
```
- Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Sample API Requests

### 1. Route Safety Calculation
- **Endpoint**: `POST http://localhost:8000/api/safety/find-route`
- **Request Body**:
  ```json
  {
    "start": "kengeri bus terminal",
    "destination": "rr nagar",
    "time": "22:00",
    "date": "2026-08-26",
    "weight_safety": 0.60,
    "weight_time": 0.25,
    "weight_distance": 0.15
  }
  ```

### 2. Spatial Clustering of Risk Zones (DBSCAN)
- **Endpoint**: `GET http://localhost:8000/api/clustering?eps=0.015&min_samples=3`
- **Response**:
  ```json
  {
    "stations": [...],
    "clusters": [
      {
        "cluster_id": 0,
        "lat": 12.9738,
        "lng": 77.5746,
        "avg_risk": 0.9022,
        "radius_meters": 6155.02,
        "station_count": 59,
        "stations": ["Cubbon Park PS", "Vidhana Soudha PS", ...]
      }
    ]
  }
  ```

---

## Scientific Limitations & Disclaimers
1. **Derived Spatial Risk Proxies**: The historical dataset comprises aggregate Bengaluru-level crime counts rather than incident-level geographic records. Station-wise values are spatial proxies.
2. **Weather Context**: Historical weather is treated as environmental context (e.g. cloud cover/rain affecting path visibility) and does not establish that weather causes crime.
3. **DBSCAN Clustering**: The clustering discovers spatial density grouping of police precincts/risk metrics, not direct crime incident hotspots.
