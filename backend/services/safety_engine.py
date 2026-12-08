import os
import time
from datetime import datetime
from typing import Optional

import numpy as np
import pandas as pd
import requests

DATA_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "data",
    "Bengaluru_Master_Dataset_2023.csv",
)


def haversine_distance(lat1, lon1, lat2, lon2):
    """Computes distance between two coordinates in kilometers using the Haversine formula."""
    earth_radius_km = 6371.0
    dlat = np.radians(lat2 - lat1)
    dlon = np.radians(lon2 - lon1)
    a = (
        np.sin(dlat / 2) ** 2
        + np.cos(np.radians(lat1)) * np.cos(np.radians(lat2)) * np.sin(dlon / 2) ** 2
    )
    c = 2 * np.arctan2(np.sqrt(a), np.sqrt(1 - a))
    return earth_radius_km * c


class SafetyEngine:
    def __init__(self):
        self.df = None
        self._weather_cache = None
        self._weather_cache_ts = 0.0
        self.load_data()

    def load_data(self):
        if os.path.exists(DATA_PATH):
            self.df = pd.read_csv(DATA_PATH)
        else:
            print(f"Warning: Dataset not found at {DATA_PATH}")

    def get_bengaluru_weather(self) -> dict:
        """Fetch current Bengaluru weather via Open-Meteo (cached 15 min) with CSV fallback."""
        now = time.time()
        if self._weather_cache and (now - self._weather_cache_ts) < 900:
            return self._weather_cache

        fallback = {
            "source": "historical_baseline",
            "temperature_c": 23.5,
            "humidity_percent": 68.0,
            "precipitation": 2.18,
            "cloud_cover": 68.5,
        }
        try:
            resp = requests.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": 12.9716,
                    "longitude": 77.5946,
                    "current": "temperature_2m,relative_humidity_2m,precipitation,cloud_cover",
                },
                timeout=2.0,
            )
            if resp.status_code == 200:
                current = resp.json().get("current", {})
                weather = {
                    "source": "live_open_meteo",
                    "temperature_c": float(current.get("temperature_2m", fallback["temperature_c"])),
                    "humidity_percent": float(current.get("relative_humidity_2m", fallback["humidity_percent"])),
                    "precipitation": float(current.get("precipitation", fallback["precipitation"])),
                    "cloud_cover": float(current.get("cloud_cover", fallback["cloud_cover"])),
                }
                self._weather_cache = weather
                self._weather_cache_ts = now
                return weather
        except Exception:
            pass

        self._weather_cache = fallback
        self._weather_cache_ts = now
        return fallback

    def get_segment_risk(
        self,
        lat: float,
        lng: float,
        hour: int,
        day_of_week: int,
        env_override: Optional[dict] = None,
    ):
        """Calculates the risk score (0-100) for a coordinate point without mutating self.df."""
        if self.df is None or len(self.df) == 0:
            return {
                "risk_score": 25.0,
                "risk_category": "Moderate",
                "nearest_station": "Unknown Station",
                "distance": 0.0,
                "breakdown": {"spatial": 25.0, "temporal": 0.0, "environmental": 0.0},
                "explanation": "No spatial risk database loaded. Showing default baseline safety parameters.",
            }

        distances = haversine_distance(
            lat,
            lng,
            self.df["latitude"].to_numpy(),
            self.df["longitude"].to_numpy(),
        )
        nearest_idx = int(np.argmin(distances))
        nearest_station = self.df.iloc[nearest_idx]
        min_dist = float(distances[nearest_idx])

        # 1. Spatial Risk: Inverse-Distance Weighting (IDW) of stations within 4km
        nearby_mask = distances <= 4.0
        if not np.any(nearby_mask):
            nearest_risk = float(nearest_station["risk_score"])
            decay = max(0.0, 1.0 - (min_dist / 15.0))
            spatial_risk_raw = nearest_risk * decay
        else:
            nearby_dists = distances[nearby_mask]
            nearby_scores = self.df["risk_score"].to_numpy()[nearby_mask]
            weights = 1.0 / (nearby_dists ** 2 + 0.1)
            spatial_risk_raw = float(np.sum(nearby_scores * weights) / np.sum(weights))

        spatial_risk = float(spatial_risk_raw * 70.0)

        # 2. Environmental factors
        avg_temp = float(nearest_station.get("avg_temperature_c", 23.0))
        avg_humid = float(nearest_station.get("avg_humidity_percent", 65.0))
        avg_precip = float(nearest_station.get("total_precipitation_mm", 790.0))
        avg_clouds = float(nearest_station.get("avg_cloud_cover_percent", 50.0))

        if env_override:
            rain = float(env_override.get("precipitation", 0.0))
            clouds = float(env_override.get("cloud_cover", 50.0))
            avg_temp = float(env_override.get("temperature_c", avg_temp))
            avg_humid = float(env_override.get("humidity_percent", avg_humid))
        else:
            rain = avg_precip / 365.0
            clouds = avg_clouds

        env_risk = 0.0
        if rain > 2.0:
            env_risk += 5.0
        if clouds > 75.0:
            env_risk += 3.0
        env_risk = min(env_risk, 10.0)

        # 3. Temporal factors
        temporal_risk = 0.0
        if hour >= 20 or hour < 5:
            temporal_risk += 18.0
        elif hour >= 18:
            temporal_risk += 8.0

        if day_of_week in [5, 6]:
            temporal_risk += 2.0

        total_risk = min(100.0, max(0.0, spatial_risk + env_risk + temporal_risk))

        if total_risk < 25.0:
            category = "Low"
        elif total_risk < 50.0:
            category = "Moderate"
        elif total_risk < 75.0:
            category = "High"
        else:
            category = "Critical"

        explanation_str = (
            f"Segment risk category is {category} ({total_risk:.1f}/100). "
            f"The nearest police precinct is {nearest_station['police_station']} "
            f"located {min_dist:.2f} km away, which has a historical risk index of {float(nearest_station['risk_score']):.2f}. "
            f"Environmental context: Temp {avg_temp:.1f}°C, Humidity {avg_humid:.1f}%. "
            f"Adjustments include +{temporal_risk:.1f} for time/day and +{env_risk:.1f} for environmental signals."
        )

        return {
            "risk_score": round(total_risk, 2),
            "risk_category": category,
            "nearest_station": str(nearest_station["police_station"]),
            "distance": round(min_dist, 2),
            "breakdown": {
                "spatial": round(spatial_risk, 2),
                "temporal": round(temporal_risk, 2),
                "environmental": round(env_risk, 2),
            },
            "explanation": explanation_str,
        }

    def evaluate_routes(
        self,
        routes_data: list,
        travel_time: str,
        travel_date: str,
        config: Optional[dict] = None,
        env_override: Optional[dict] = None,
    ):
        if config is None:
            config = {
                "weight_safety": 0.60,
                "weight_time": 0.25,
                "weight_distance": 0.15,
                "thresholds": {"low": 25, "moderate": 50, "high": 75},
            }

        try:
            dt = datetime.strptime(travel_date, "%Y-%m-%d")
            day_of_week = dt.weekday()
        except Exception:
            day_of_week = datetime.now().weekday()

        try:
            hour = int(travel_time.split(":")[0])
        except Exception:
            hour = datetime.now().hour

        processed_routes = []
        for i, route in enumerate(routes_data):
            coords = route.get("coordinates", [])
            if not coords:
                continue

            sampled_coords = coords
            if len(coords) > 25:
                step = max(1, len(coords) // 15)
                sampled_coords = coords[::step]
                if sampled_coords[-1] != coords[-1]:
                    sampled_coords.append(coords[-1])

            segments_risk = []
            for pt in sampled_coords:
                pt_risk = self.get_segment_risk(pt[0], pt[1], hour, day_of_week, env_override=env_override)
                segments_risk.append({"lat": pt[0], "lng": pt[1], **pt_risk})

            avg_risk = float(np.mean([s["risk_score"] for s in segments_risk]))
            max_risk = float(np.max([s["risk_score"] for s in segments_risk]))

            high_count = sum(1 for s in segments_risk if s["risk_category"] in ["High", "Critical"])
            high_percent = (high_count / len(segments_risk)) * 100.0

            if avg_risk < config["thresholds"]["low"]:
                route_category = "Low Risk"
            elif avg_risk < config["thresholds"]["moderate"]:
                route_category = "Moderate Risk"
            elif avg_risk < config["thresholds"]["high"]:
                route_category = "High Risk"
            else:
                route_category = "Critical Risk"

            processed_routes.append(
                {
                    "id": i,
                    "name": route.get("name", f"Alternative Route {i+1}"),
                    "distance_km": round(route.get("distance_meters", 0) / 1000.0, 2),
                    "duration_mins": round(route.get("duration_seconds", 0) / 60.0, 1),
                    "distance_meters": route.get("distance_meters", 0),
                    "duration_seconds": route.get("duration_seconds", 0),
                    "avg_risk": round(avg_risk, 2),
                    "max_risk": round(max_risk, 2),
                    "risk_category": route_category,
                    "high_risk_percentage": round(high_percent, 1),
                    "segments": segments_risk,
                    "coordinates": coords,
                }
            )

        if not processed_routes:
            return None

        min_time = min(r["duration_seconds"] for r in processed_routes)
        max_time = max(r["duration_seconds"] for r in processed_routes)
        min_dist = min(r["distance_meters"] for r in processed_routes)
        max_dist = max(r["distance_meters"] for r in processed_routes)

        # Normalize weights safely so they always sum to 1.0
        w_safety = float(config.get("weight_safety", 0.6))
        w_time = float(config.get("weight_time", 0.25))
        w_dist = float(config.get("weight_distance", 0.15))
        w_total = w_safety + w_time + w_dist
        if w_total <= 0:
            w_safety, w_time, w_dist = 0.6, 0.25, 0.15
        else:
            w_safety /= w_total
            w_time /= w_total
            w_dist /= w_total

        for r in processed_routes:
            safety_score = 100.0 - r["avg_risk"]
            time_score = (
                100.0
                if max_time == min_time
                else 100.0 * (1.0 - (r["duration_seconds"] - min_time) / (max_time - min_time))
            )
            dist_score = (
                100.0
                if max_dist == min_dist
                else 100.0 * (1.0 - (r["distance_meters"] - min_dist) / (max_dist - min_dist))
            )

            utility = w_safety * safety_score + w_time * time_score + w_dist * dist_score
            r["utility_score"] = round(utility, 2)

        processed_routes.sort(key=lambda x: x["utility_score"], reverse=True)
        for idx, r in enumerate(processed_routes):
            r["is_recommended"] = idx == 0

        return processed_routes
