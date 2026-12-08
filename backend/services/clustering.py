import os
import pandas as pd
import numpy as np
from sklearn.cluster import DBSCAN
def resolve_data_path():
    if os.getenv("DATA_PATH"):
        return os.getenv("DATA_PATH")
    root_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "Bengaluru_Master_Dataset_2023.csv")
    if os.path.exists(root_path):
        return root_path
    backend_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "Bengaluru_Master_Dataset_2023.csv")
    if os.path.exists(backend_path):
        return backend_path
    cwd_path = os.path.join(os.getcwd(), "data", "Bengaluru_Master_Dataset_2023.csv")
    if os.path.exists(cwd_path):
        return cwd_path
    return root_path

DATA_PATH = resolve_data_path()

def get_spatial_clusters(eps: float = 0.02, min_samples: int = 3):
    """
    Performs DBSCAN clustering on Bengaluru police station coordinates
    to discover spatial clusters of police-station/risk zones.
    """
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)
    coords = df[['latitude', 'longitude']].values

    # Fit DBSCAN
    db = DBSCAN(eps=eps, min_samples=min_samples).fit(coords)
    labels = db.labels_

    df['cluster'] = labels

    stations_list = []
    for _, row in df.iterrows():
        stations_list.append({
            "name": row["police_station"],
            "lat": float(row["latitude"]),
            "lng": float(row["longitude"]),
            "risk_score": float(row["risk_score"]),
            "risk_category": row["risk_category"],
            "cluster_id": int(row["cluster"])
        })

    # Summarize clusters for mapping overlays
    unique_labels = set(labels)
    clusters_summary = []
    
    for label in unique_labels:
        if label == -1:
            continue # Noise points
            
        cluster_points = df[df['cluster'] == label]
        mean_lat = float(cluster_points['latitude'].mean())
        mean_lng = float(cluster_points['longitude'].mean())
        avg_risk = float(cluster_points['risk_score'].mean())
        
        # Determine radius as maximum distance from cluster center (simplified degree-based)
        max_dist_deg = float(np.max(np.sqrt((cluster_points['latitude'] - mean_lat)**2 + (cluster_points['longitude'] - mean_lng)**2)))
        radius_meters = max_dist_deg * 111000  # 1 degree is roughly 111km
        
        clusters_summary.append({
            "cluster_id": int(label),
            "lat": mean_lat,
            "lng": mean_lng,
            "avg_risk": avg_risk,
            "radius_meters": radius_meters,
            "station_count": len(cluster_points),
            "stations": list(cluster_points['police_station'].values)
        })

    return {
        "stations": stations_list,
        "clusters": clusters_summary
    }
