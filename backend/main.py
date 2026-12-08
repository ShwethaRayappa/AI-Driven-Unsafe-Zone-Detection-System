import os
import requests
from datetime import datetime
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict
import pandas as pd
import numpy as np

from services.clustering import get_spatial_clusters
from services.safety_engine import SafetyEngine
from utils.db import create_user, get_user_by_phone, get_user_by_id, create_sos_alert

# Load env variables
from dotenv import load_dotenv
load_dotenv(dotenv_path=os.path.join(os.path.dirname(os.path.dirname(__file__)), "server", ".env"))

app = FastAPI(title="SheSecure Crime Risk Assessment Backend")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
@app.get("/health")
@app.get("/api")
@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "message": "SheSecure backend is active and reachable",
        "timestamp": datetime.now().isoformat()
    }

safety_engine = SafetyEngine()

# Pre-mapped coordinates for common Bengaluru locations (Fallback / Geocoding lookup)
BENGALURU_LOCATIONS = {
    "kengeri bus terminal": (12.9104, 77.4815),
    "kengeri": (12.9104, 77.4815),
    "rr nagar bangalore": (12.9284, 77.5206),
    "rr nagar": (12.9284, 77.5206),
    "majestic": (12.9766, 77.5712),
    "bengaluru majestic": (12.9766, 77.5712),
    "indiranagar": (12.9784, 77.6408),
    "whitefield": (12.9698, 77.7499),
    "yeshwanthpur": (13.0180, 77.5581),
    "hebbal": (13.0384, 77.5897),
    "electronic city": (12.8400, 77.6631),
    "koramangala": (12.9339, 77.6186),
    "cubbon park": (12.9780, 77.5950),
    "vidhana soudha": (12.9796, 77.5912),
    "mg road": (12.9740, 77.6085),
    "hsr layout": (12.9141, 77.6385),
    "jayanagar": (12.9286, 77.5814),
    "malleshwaram": (12.9966, 77.5696),
    "banashankari": (12.9293, 77.5680),
}

# Polyline decoder
def decode_polyline(polyline_str: str) -> List[tuple]:
    index, lat, lng = 0, 0, 0
    coordinates = []
    while index < len(polyline_str):
        shift, result = 0, 0
        while True:
            byte = ord(polyline_str[index]) - 63
            index += 1
            result |= (byte & 0x1f) << shift
            shift += 5
            if not byte >= 0x20:
                break
        dlat = ~(result >> 1) if result & 1 else result >> 1
        lat += dlat

        shift, result = 0, 0
        while True:
            byte = ord(polyline_str[index]) - 63
            index += 1
            result |= (byte & 0x1f) << shift
            shift += 5
            if not byte >= 0x20:
                break
        dlng = ~(result >> 1) if result & 1 else result >> 1
        lng += dlng
        coordinates.append((lat / 100000.0, lng / 100000.0))
    return coordinates

# Models
class SignupRequest(BaseModel):
    name: str
    phone: str
    address: Optional[str] = ""
    emergencyContact: Optional[str] = ""

class LoginRequest(BaseModel):
    phone: str

class FindRouteRequest(BaseModel):
    start: str
    destination: str
    time: str
    date: Optional[str] = None
    weight_safety: Optional[float] = 0.60
    weight_time: Optional[float] = 0.25
    weight_distance: Optional[float] = 0.15

class SOSRequest(BaseModel):
    userId: str
    location: Dict[str, float]
    snapshot: Optional[str] = None

class SOSLocationRequest(BaseModel):
    userId: str
    location: Dict[str, float]

class ChatRequest(BaseModel):
    message: str

def geocode_location(address: str, api_key: str = None) -> tuple:
    address_clean = address.strip().lower()
    # 1. Local Lookup
    for name, coords in BENGALURU_LOCATIONS.items():
        if name in address_clean:
            return coords

    # 2. Google Maps API Geocoding
    if api_key:
        try:
            url = f"https://maps.googleapis.com/maps/api/geocode/json?address={address}+Bengaluru&key={api_key}"
            res = requests.get(url, timeout=5).json()
            if res.get("status") == "OK":
                loc = res["results"][0]["geometry"]["location"]
                return (loc["lat"], loc["lng"])
        except Exception as e:
            print("Geocoding API error:", e)

    # 3. Default Center fallback
    return (12.9716, 77.5946)

def format_user_response(user_dict: dict) -> dict:
    if not user_dict:
        return None
    res = dict(user_dict)
    res["_id"] = res["id"]
    res["emergencyContact"] = res.pop("emergency_contact", "")
    return res

@app.post("/api/auth/signup")
@app.post("/api/auth/register")
def signup(data: SignupRequest):
    clean_name = data.name.strip()
    clean_phone = data.phone.strip()
    clean_address = (data.address or "").strip()
    clean_emergency = (data.emergencyContact or "").strip()

    if not clean_name:
        raise HTTPException(status_code=422, detail="Full Name is required.")
    if not clean_phone:
        raise HTTPException(status_code=422, detail="Contact number is required.")
    if not clean_address:
        raise HTTPException(status_code=422, detail="Address is required.")

    # Check if user already exists
    existing = get_user_by_phone(clean_phone)
    if existing:
        raise HTTPException(
            status_code=409,
            detail="An account with this phone number already exists. Please log in."
        )

    user = create_user(clean_name, clean_phone, clean_address, clean_emergency)
    if not user:
        raise HTTPException(
            status_code=409,
            detail="An account with this phone number already exists. Please log in."
        )
    return {"token": user["id"], "user": format_user_response(user)}

@app.post("/api/auth/login")
def login(data: LoginRequest):
    clean_phone = data.phone.strip()
    if not clean_phone:
        raise HTTPException(status_code=422, detail="Contact number is required.")
    user = get_user_by_phone(clean_phone)
    if not user:
        raise HTTPException(status_code=404, detail="Account not found. Please verify your phone number or sign up.")
    return {"token": user["id"], "user": format_user_response(user)}

@app.get("/api/auth/profile")
def profile(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized")
    token = authorization.split(" ")[1]
    user = get_user_by_id(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return format_user_response(user)

@app.post("/api/safety/find-route")
def find_route(data: FindRouteRequest):
    api_key = os.getenv("GOOGLE_MAPS_API_KEY")
    start_coords = geocode_location(data.start, api_key)
    dest_coords = geocode_location(data.destination, api_key)

    routes = []
    
    # Try calling Google Directions API
    if api_key:
        try:
            url = f"https://maps.googleapis.com/maps/api/directions/json?origin={start_coords[0]},{start_coords[1]}&destination={dest_coords[0]},{dest_coords[1]}&alternatives=true&key={api_key}"
            res = requests.get(url, timeout=5).json()
            if res.get("status") == "OK":
                for idx, g_route in enumerate(res["routes"]):
                    polyline_pts = g_route["overview_polyline"]["points"]
                    coords = decode_polyline(polyline_pts)
                    leg = g_route["legs"][0]
                    routes.append({
                        "name": g_route.get("summary", f"Route {idx+1}") or f"Route {idx+1}",
                        "distance_meters": leg["distance"]["value"],
                        "duration_seconds": leg["duration"]["value"],
                        "coordinates": coords
                    })
        except Exception as e:
            print("Directions API call failed, falling back to mock routing:", e)

    # Query OSRM for real road geometries if Google Directions API is absent or fails
    if not routes:
        try:
            osrm_url = f"https://router.project-osrm.org/route/v1/driving/{start_coords[1]},{start_coords[0]};{dest_coords[1]},{dest_coords[0]}?overview=full&geometries=geojson&alternatives=true"
            osrm_res = requests.get(osrm_url, timeout=8).json()
            if osrm_res.get("code") == "Ok" and osrm_res.get("routes"):
                for idx, r in enumerate(osrm_res["routes"]):
                    raw_coords = r["geometry"]["coordinates"]  # [lon, lat]
                    coords = [(pt[1], pt[0]) for pt in raw_coords]
                    name = "Safe Corridor (via Main Arteries)" if idx == 0 else f"Alternative Route (via Secondary Lanes)"
                    routes.append({
                        "name": name,
                        "distance_meters": int(r["distance"]),
                        "duration_seconds": int(r["duration"]),
                        "coordinates": coords
                    })

            # If only 1 route was returned, query alternative candidate via intermediate road waypoint
            if len(routes) == 1:
                mid_lat = (start_coords[0] + dest_coords[0]) / 2.0
                mid_lng = (start_coords[1] + dest_coords[1]) / 2.0
                d_lat = dest_coords[0] - start_coords[0]
                d_lng = dest_coords[1] - start_coords[1]
                wp_lat = mid_lat - d_lng * 0.25
                wp_lng = mid_lng + d_lat * 0.25
                wp_url = f"https://router.project-osrm.org/route/v1/driving/{start_coords[1]},{start_coords[0]};{wp_lng},{wp_lat};{dest_coords[1]},{dest_coords[0]}?overview=full&geometries=geojson"
                wp_res = requests.get(wp_url, timeout=6).json()
                if wp_res.get("code") == "Ok" and wp_res.get("routes"):
                    raw_alt = wp_res["routes"][0]["geometry"]["coordinates"]
                    alt_coords = [(pt[1], pt[0]) for pt in raw_alt]
                    routes.append({
                        "name": "Alternative Route (via Inner Transit)",
                        "distance_meters": int(wp_res["routes"][0]["distance"]),
                        "duration_seconds": int(wp_res["routes"][0]["duration"]),
                        "coordinates": alt_coords
                    })
        except Exception as e:
            print("OSRM query in backend encountered error:", e)

    # Evaluate safety metrics and choose safest
    config = {
        "weight_safety": data.weight_safety,
        "weight_time": data.weight_time,
        "weight_distance": data.weight_distance,
        "thresholds": {"low": 25, "moderate": 50, "high": 75}
    }
    
    date_str = data.date if data.date else datetime.now().strftime("%Y-%m-%d")
    evaluated_routes = safety_engine.evaluate_routes(routes, data.time, date_str, config)

    if not evaluated_routes:
        raise HTTPException(status_code=500, detail="Error evaluating routing alternatives")

    # Safest is the recommended route (which is sorted first based on utility score)
    recommended = evaluated_routes[0]
    
    # We return the list of alternative routes in the structure expected by the client
    # Shortest vs Safest for compatibility with SheSecure UI
    # Find the shortest route by distance_meters
    shortest = min(evaluated_routes, key=lambda x: x["distance_meters"])
    
    return {
        "recommended": recommended,
        "shortest": shortest,
        "safest": recommended, # recommended is already optimized for safety
        "alternatives": evaluated_routes
    }

@app.post("/api/safety/legal-chat")
def legal_chat(data: ChatRequest):
    msg = data.message.lower()
    response = "I am your SheSecure Legal Assistant. I can help you understand laws related to women's safety in Bengaluru."

    if "stalking" in msg or "stalk" in msg:
        response = "Stalking is a punishable offense under Section 354D of the Indian Penal Code (IPC). It includes following a woman, contacting her despite clear indication of disinterest, or monitoring her use of internet/electronic communication."
    elif "emergency" in msg or "police" in msg or "procedure" in msg:
        response = "In case of emergency, you can call 112 (National Emergency Number) or 1091 (Women Helpline). You have the right to file a Zero FIR at any police station, regardless of where the incident occurred."
    elif "harassment" in msg or "harass" in msg:
        response = "Sexual harassment is covered under IPC Section 354A. It includes physical contact, unwelcome sexual remarks, or showing pornography against a woman's will."
    elif "domestic" in msg or "violence" in msg:
        response = "Domestic violence is addressed under the Protection of Women from Domestic Violence Act, 2005, which provides protection orders, residence orders, and monetary relief."
    else:
        response = "Based on your query, you can reference IPC Sections 354 (outraging modesty), 354A (sexual harassment), or 354C (voyeurism). In Bengaluru, the Suraksha App is also available for rapid emergency response."

    return {"response": response}

@app.post("/api/sos/trigger-sos")
def trigger_sos(data: Dict):
    user_id = data.get("userId")
    loc = data.get("location", {})
    snapshot = data.get("snapshot")
    alert = create_sos_alert(user_id, loc.get("lat"), loc.get("lng"), snapshot)
    return {"success": True, "message": "EMERGENCY ALERT TRIGGERED", "alert": alert}

@app.post("/api/sos/send-location")
def send_location(data: Dict):
    # Endpoint to simulate sending/updating live location coordinates
    return {"success": True}

@app.get("/api/clustering")
def clustering(eps: float = 0.02, min_samples: int = 3):
    return get_spatial_clusters(eps, min_samples)

@app.get("/api/methodology")
def methodology():
    return {
        "limitation_statement": (
            "The available 2023 crime data consists of aggregate Bengaluru-level crime counts "
            "rather than incident-level geographic records. Therefore, the current system produces "
            "a derived spatial risk score rather than a calibrated probability of crime at a specific location."
        ),
        "environmental_statement": (
            "Historical weather data is used as environmental context to adjust segment risks "
            "(e.g., sky clarity/precipitation affecting visibility) and does not establish that weather causes crime."
        ),
        "dbscan_statement": (
            "DBSCAN is applied on police precinct coordinates weighted by risk ratings. "
            "It groups police-station/risk zones into spatial clusters and does not represent actual crime incident hotspots."
        )
    }

if __name__ == "__main__":
    import uvicorn
    # Support dynamic cloud assigned PORT or default to 8000
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
