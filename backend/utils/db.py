import os
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional

DEFAULT_DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "data",
    "shesecure.db",
)
DB_PATH = os.getenv("DATABASE_PATH", DEFAULT_DB_PATH)


def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _ensure_columns(cursor: sqlite3.Cursor, table: str, columns: Dict[str, str]) -> None:
    existing = {row["name"] for row in cursor.execute(f"PRAGMA table_info({table})").fetchall()}
    for col_name, col_def in columns.items():
        if col_name not in existing:
            cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}")


def init_db() -> None:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT UNIQUE NOT NULL,
            password_hash TEXT,
            role TEXT DEFAULT 'user',
            address TEXT DEFAULT '',
            emergency_contact TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    _ensure_columns(
        cursor,
        "users",
        {
            "password_hash": "TEXT",
            "role": "TEXT DEFAULT 'user'",
            "updated_at": "TIMESTAMP",
        },
    )

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sos_alerts (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            snapshot TEXT,
            status TEXT DEFAULT 'active',
            notes TEXT DEFAULT '',
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            resolved_at TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    """)
    _ensure_columns(
        cursor,
        "sos_alerts",
        {
            "notes": "TEXT DEFAULT ''",
            "resolved_at": "TIMESTAMP",
        },
    )

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS emergency_contacts (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            relationship TEXT DEFAULT 'Family',
            is_primary INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS route_history (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            start_location TEXT NOT NULL,
            destination TEXT NOT NULL,
            travel_time TEXT NOT NULL,
            travel_date TEXT NOT NULL,
            recommended_name TEXT,
            avg_risk REAL,
            risk_category TEXT,
            distance_km REAL,
            duration_mins REAL,
            utility_score REAL,
            is_saved INTEGER DEFAULT 0,
            notes TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    """)

    conn.commit()
    conn.close()


init_db()


# ---------- Users ----------
def create_user(
    name: str,
    phone: str,
    password_hash: str,
    address: str = "",
    emergency_contact: str = "",
    role: str = "user",
) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    user_id = uuid.uuid4().hex[:24]
    try:
        cursor.execute(
            """
            INSERT INTO users (id, name, phone, password_hash, role, address, emergency_contact)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, name, phone, password_hash, role, address, emergency_contact),
        )
        # Also auto-create primary emergency contact if provided
        if emergency_contact:
            cursor.execute(
                """
                INSERT INTO emergency_contacts (id, user_id, name, phone, relationship, is_primary)
                VALUES (?, ?, ?, ?, ?, 1)
                """,
                (uuid.uuid4().hex[:24], user_id, "Primary Emergency Contact", emergency_contact, "Emergency"),
            )
        conn.commit()
        cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        user = cursor.fetchone()
        return dict(user) if user else None
    except sqlite3.IntegrityError:
        return None
    finally:
        conn.close()


def get_user_by_phone(phone: str) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE phone = ?", (phone,))
    user = cursor.fetchone()
    conn.close()
    return dict(user) if user else None


def get_user_by_id(user_id: str) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
    user = cursor.fetchone()
    conn.close()
    return dict(user) if user else None


def update_user_profile(
    user_id: str,
    name: str,
    address: str,
    emergency_contact: str,
) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    cursor.execute(
        """
        UPDATE users
        SET name = ?, address = ?, emergency_contact = ?, updated_at = ?
        WHERE id = ?
        """,
        (name, address, emergency_contact, now_iso, user_id),
    )
    conn.commit()
    cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
    user = cursor.fetchone()
    conn.close()
    return dict(user) if user else None


def update_user_password(user_id: str, password_hash: str) -> bool:
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    cursor.execute(
        "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
        (password_hash, now_iso, user_id),
    )
    changed = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return changed


# ---------- SOS Alerts ----------
def create_sos_alert(
    user_id: str,
    lat: float,
    lng: float,
    snapshot: Optional[str] = None,
    notes: str = "",
) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    alert_id = uuid.uuid4().hex[:24]
    cursor.execute(
        """
        INSERT INTO sos_alerts (id, user_id, latitude, longitude, snapshot, notes)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (alert_id, user_id, lat, lng, snapshot, notes),
    )
    conn.commit()
    cursor.execute("SELECT * FROM sos_alerts WHERE id = ?", (alert_id,))
    alert = cursor.fetchone()
    conn.close()
    return dict(alert) if alert else None


def list_sos_alerts(user_id: str, limit: int = 50) -> List[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT id, user_id, latitude, longitude, snapshot, status, notes, timestamp, resolved_at
        FROM sos_alerts
        WHERE user_id = ?
        ORDER BY timestamp DESC
        LIMIT ?
        """,
        (user_id, limit),
    )
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows


def resolve_sos_alert(alert_id: str, user_id: str, notes: Optional[str] = None) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    if notes is not None:
        cursor.execute(
            """
            UPDATE sos_alerts
            SET status = 'resolved', resolved_at = ?, notes = ?
            WHERE id = ? AND user_id = ?
            """,
            (now_iso, notes, alert_id, user_id),
        )
    else:
        cursor.execute(
            """
            UPDATE sos_alerts
            SET status = 'resolved', resolved_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (now_iso, alert_id, user_id),
        )
    conn.commit()
    cursor.execute("SELECT * FROM sos_alerts WHERE id = ? AND user_id = ?", (alert_id, user_id))
    alert = cursor.fetchone()
    conn.close()
    return dict(alert) if alert else None


def delete_sos_alert(alert_id: str, user_id: str) -> bool:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM sos_alerts WHERE id = ? AND user_id = ?", (alert_id, user_id))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


# ---------- Emergency Contacts ----------
def list_emergency_contacts(user_id: str) -> List[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT * FROM emergency_contacts
        WHERE user_id = ?
        ORDER BY is_primary DESC, created_at DESC
        """,
        (user_id,),
    )
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows


def create_emergency_contact(
    user_id: str,
    name: str,
    phone: str,
    relationship: str = "Family",
    is_primary: bool = False,
) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    contact_id = uuid.uuid4().hex[:24]
    if is_primary:
        cursor.execute("UPDATE emergency_contacts SET is_primary = 0 WHERE user_id = ?", (user_id,))
    cursor.execute(
        """
        INSERT INTO emergency_contacts (id, user_id, name, phone, relationship, is_primary)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (contact_id, user_id, name, phone, relationship, 1 if is_primary else 0),
    )
    conn.commit()
    cursor.execute("SELECT * FROM emergency_contacts WHERE id = ?", (contact_id,))
    contact = cursor.fetchone()
    conn.close()
    return dict(contact) if contact else None


def update_emergency_contact(
    contact_id: str,
    user_id: str,
    name: str,
    phone: str,
    relationship: str,
    is_primary: bool,
) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    if is_primary:
        cursor.execute("UPDATE emergency_contacts SET is_primary = 0 WHERE user_id = ?", (user_id,))
    cursor.execute(
        """
        UPDATE emergency_contacts
        SET name = ?, phone = ?, relationship = ?, is_primary = ?
        WHERE id = ? AND user_id = ?
        """,
        (name, phone, relationship, 1 if is_primary else 0, contact_id, user_id),
    )
    conn.commit()
    cursor.execute(
        "SELECT * FROM emergency_contacts WHERE id = ? AND user_id = ?",
        (contact_id, user_id),
    )
    contact = cursor.fetchone()
    conn.close()
    return dict(contact) if contact else None


def delete_emergency_contact(contact_id: str, user_id: str) -> bool:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "DELETE FROM emergency_contacts WHERE id = ? AND user_id = ?",
        (contact_id, user_id),
    )
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


# ---------- Route History & Saved Routes ----------
def create_route_history(
    user_id: str,
    start_location: str,
    destination: str,
    travel_time: str,
    travel_date: str,
    recommended_name: str,
    avg_risk: float,
    risk_category: str,
    distance_km: float,
    duration_mins: float,
    utility_score: float,
) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    route_id = uuid.uuid4().hex[:24]
    cursor.execute(
        """
        INSERT INTO route_history (
            id, user_id, start_location, destination, travel_time, travel_date,
            recommended_name, avg_risk, risk_category, distance_km, duration_mins, utility_score
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            route_id,
            user_id,
            start_location,
            destination,
            travel_time,
            travel_date,
            recommended_name,
            avg_risk,
            risk_category,
            distance_km,
            duration_mins,
            utility_score,
        ),
    )
    conn.commit()
    cursor.execute("SELECT * FROM route_history WHERE id = ?", (route_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def list_route_history(user_id: str, saved_only: bool = False, limit: int = 30) -> List[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    if saved_only:
        cursor.execute(
            """
            SELECT * FROM route_history
            WHERE user_id = ? AND is_saved = 1
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        )
    else:
        cursor.execute(
            """
            SELECT * FROM route_history
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        )
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows


def update_route_history(
    route_id: str,
    user_id: str,
    is_saved: Optional[bool] = None,
    notes: Optional[str] = None,
) -> Optional[dict]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM route_history WHERE id = ? AND user_id = ?", (route_id, user_id))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return None
    new_saved = int(is_saved) if is_saved is not None else existing["is_saved"]
    new_notes = notes if notes is not None else existing["notes"]
    cursor.execute(
        "UPDATE route_history SET is_saved = ?, notes = ? WHERE id = ? AND user_id = ?",
        (new_saved, new_notes, route_id, user_id),
    )
    conn.commit()
    cursor.execute("SELECT * FROM route_history WHERE id = ?", (route_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def delete_route_history(route_id: str, user_id: str) -> bool:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM route_history WHERE id = ? AND user_id = ?", (route_id, user_id))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted
