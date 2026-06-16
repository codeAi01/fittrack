import sqlite3
import os

DB_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "fittrack.db"))

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # User Profile table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS user_profile (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        age INTEGER NOT NULL,
        gender TEXT NOT NULL,
        weight REAL NOT NULL,
        height REAL NOT NULL,
        activity_level TEXT NOT NULL,
        target_calories REAL NOT NULL
    )
    """)
    
    # Food Log table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS food_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date_str TEXT NOT NULL,
        food_name TEXT NOT NULL,
        calories REAL NOT NULL,
        quantity REAL NOT NULL,
        original_text TEXT NOT NULL
    )
    """)
    
    # Venues table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS venues (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        neighborhood TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        category TEXT NOT NULL
    )
    """)
    
    # Menu Items table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS menu_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        venue_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        calories REAL NOT NULL,
        is_healthy INTEGER NOT NULL,
        category TEXT NOT NULL,
        FOREIGN KEY (venue_id) REFERENCES venues(id)
    )
    """)
    
    # Seed default user profile if empty
    cursor.execute("SELECT COUNT(*) FROM user_profile")
    if cursor.fetchone()[0] == 0:
        cursor.execute("""
        INSERT INTO user_profile (age, gender, weight, height, activity_level, target_calories)
        VALUES (28, 'male', 75.0, 178.0, 'moderate', 2500.0)
        """)
        
    conn.commit()
    conn.close()
