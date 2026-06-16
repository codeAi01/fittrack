import os
import math
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional

from backend.app.database import init_db, get_db_connection
from backend.app.data_seeder import seed_data
from backend.app.models import (
    UserProfileUpdate,
    UserProfileResponse,
    FoodLogInput,
    FoodLogResponse,
    FoodLogResponseItem,
    FoodLogHistoryItem,
    VenueResponse,
    MenuItemResponse,
    NLPQueryRequest
)
from backend.app.nlp import parse_food_log, parse_search_query

app = FastAPI(title="FitTrack API", description="Calorie Intake and Budget Place Recommendation Engine")

# CORS middleware to allow connection from Frontend container/host
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    # Initialize SQLite database and Seed default values
    init_db()
    seed_data()

# Calorie Calculation logic based on Mifflin-St Jeor Equation
def calculate_tdee(age: int, gender: str, weight: float, height: float, activity_level: str) -> float:
    # BMR calculation
    if gender.lower() == "male":
        bmr = 10 * weight + 6.25 * height - 5 * age + 5
    else:
        bmr = 10 * weight + 6.25 * height - 5 * age - 161
        
    # Activity Level multiplier
    multipliers = {
        "sedentary": 1.2,
        "light": 1.375,
        "moderate": 1.55,
        "active": 1.725,
        "very_active": 1.9
    }
    multiplier = multipliers.get(activity_level.lower(), 1.2)
    return round(bmr * multiplier)

@app.get("/api/profile", response_model=UserProfileResponse)
def get_profile():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM user_profile ORDER BY id DESC LIMIT 1")
    row = cursor.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Profile not found")
    return dict(row)

@app.post("/api/profile", response_model=UserProfileResponse)
def update_profile(profile: UserProfileUpdate):
    target_cal = calculate_tdee(
        profile.age, profile.gender, profile.weight, profile.height, profile.activity_level
    )
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO user_profile (age, gender, weight, height, activity_level, target_calories)
    VALUES (?, ?, ?, ?, ?, ?)
    """, (profile.age, profile.gender.lower(), profile.weight, profile.height, profile.activity_level.lower(), target_cal))
    conn.commit()
    
    # Get the newly created profile
    cursor.execute("SELECT * FROM user_profile ORDER BY id DESC LIMIT 1")
    new_profile = cursor.fetchone()
    conn.close()
    return dict(new_profile)

@app.post("/api/calorie/log-text", response_model=FoodLogResponse)
def log_calories_nlp(log_input: FoodLogInput):
    if not log_input.text.strip():
        return FoodLogResponse(success=False, parsed_items=[], total_calories=0.0, message="Empty food log input")
        
    parsed_items, total_calories = parse_food_log(log_input.text)
    
    if not parsed_items:
        return FoodLogResponse(success=False, parsed_items=[], total_calories=0.0, message="Could not recognize any food items. Please be more specific.")
        
    # Write parsed items to SQLite DB
    conn = get_db_connection()
    cursor = conn.cursor()
    for item in parsed_items:
        cursor.execute("""
        INSERT INTO food_log (date_str, food_name, calories, quantity, original_text)
        VALUES (?, ?, ?, ?, ?)
        """, (log_input.date_str, f"{item['food_name']} ({item['unit']})", item['calories'], item['quantity'], log_input.text))
    conn.commit()
    conn.close()
    
    response_items = [
        FoodLogResponseItem(
            food_name=item["food_name"],
            quantity=item["quantity"],
            unit=item["unit"],
            calories=item["calories"]
        ) for item in parsed_items
    ]
    
    return FoodLogResponse(
        success=True,
        parsed_items=response_items,
        total_calories=total_calories,
        message=f"Successfully logged {len(parsed_items)} items for a total of {total_calories} kcal."
    )

@app.get("/api/calorie/history", response_model=List[FoodLogHistoryItem])
def get_calorie_history(date_str: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM food_log WHERE date_str = ? ORDER BY id DESC", (date_str,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

@app.delete("/api/calorie/history/{log_id}")
def delete_calorie_log(log_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM food_log WHERE id = ?", (log_id,))
    conn.commit()
    conn.close()
    return {"success": True, "message": "Log deleted successfully"}

# Helper to calculate Euclidean distance between coordinates
def get_distance(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    return math.sqrt((lat1 - lat2) ** 2 + (lng1 - lng2) ** 2)

@app.get("/api/places/search", response_model=List[VenueResponse])
def search_places(
    latitude: float,
    longitude: float,
    budget: Optional[float] = None,
    healthiness: str = "both",  # healthy, unhealthy, both
    neighborhood: Optional[str] = None
):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Query all venues
    if neighborhood:
        cursor.execute("SELECT * FROM venues WHERE neighborhood = ?", (neighborhood,))
    else:
        cursor.execute("SELECT * FROM venues")
        
    venues_rows = cursor.fetchall()
    results = []
    
    for v_row in venues_rows:
        venue = dict(v_row)
        v_id = venue["id"]
        
        # Load menu items for this venue
        cursor.execute("SELECT * FROM menu_items WHERE venue_id = ?", (v_id,))
        menu_rows = cursor.fetchall()
        
        filtered_menu = []
        healthy_cnt = 0
        unhealthy_cnt = 0
        
        for m_row in menu_rows:
            menu_item = dict(m_row)
            # Boolean conversions
            is_healthy = bool(menu_item["is_healthy"])
            menu_item["is_healthy"] = is_healthy
            
            # Count healthy/unhealthy stats
            if is_healthy:
                healthy_cnt += 1
            else:
                unhealthy_cnt += 1
                
            # Filter by budget
            if budget is not None and menu_item["price"] > budget:
                continue
                
            # Filter by healthiness preference
            if healthiness == "healthy" and not is_healthy:
                continue
            if healthiness == "unhealthy" and is_healthy:
                continue
                
            filtered_menu.append(MenuItemResponse(**menu_item))
            
        # If venue matches budget + health filters, append
        # (Only show restaurants that actually have matching items within criteria)
        if len(filtered_menu) > 0:
            venue_response = VenueResponse(
                id=venue["id"],
                name=venue["name"],
                neighborhood=venue["neighborhood"],
                latitude=venue["latitude"],
                longitude=venue["longitude"],
                category=venue["category"],
                healthy_count=healthy_cnt,
                unhealthy_count=unhealthy_cnt,
                menu_items=filtered_menu
            )
            results.append(venue_response)
            
    conn.close()
    
    # Sort by distance
    results.sort(key=lambda x: get_distance(latitude, longitude, x.latitude, x.longitude))
    return results

@app.post("/api/places/query", response_model=List[VenueResponse])
def search_places_nlp(req: NLPQueryRequest):
    """
    NLP search query endpoint that parses natural queries, e.g.:
    "Find cheap healthy places in Westside under $15"
    """
    filters = parse_search_query(req.query)
    
    # Search places using parsed filters
    return search_places(
        latitude=req.latitude,
        longitude=req.longitude,
        budget=filters["budget"],
        healthiness=filters["healthiness"],
        neighborhood=filters["neighborhood"]
    )
