from pydantic import BaseModel
from typing import List, Optional

class UserProfileUpdate(BaseModel):
    age: int
    gender: str
    weight: float  # in kg
    height: float  # in cm
    activity_level: str # sedentary, light, moderate, active, very_active

class UserProfileResponse(BaseModel):
    id: int
    age: int
    gender: str
    weight: float
    height: float
    activity_level: str
    target_calories: float

class FoodLogInput(BaseModel):
    text: str
    date_str: str  # YYYY-MM-DD

class FoodLogResponseItem(BaseModel):
    food_name: str
    quantity: float
    unit: str
    calories: float

class FoodLogResponse(BaseModel):
    success: bool
    parsed_items: List[FoodLogResponseItem]
    total_calories: float
    message: str

class FoodLogHistoryItem(BaseModel):
    id: int
    date_str: str
    food_name: str
    calories: float
    quantity: float
    original_text: str

class MenuItemResponse(BaseModel):
    id: int
    venue_id: int
    name: str
    price: float
    calories: float
    is_healthy: bool
    category: str

class VenueResponse(BaseModel):
    id: int
    name: str
    neighborhood: str
    latitude: float
    longitude: float
    category: str
    healthy_count: int
    unhealthy_count: int
    menu_items: List[MenuItemResponse]

class NLPQueryRequest(BaseModel):
    query: str
    latitude: float
    longitude: float
