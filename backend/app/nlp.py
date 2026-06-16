import re
import difflib
import nltk

# Pre-download NLTK resources safely
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    try:
        nltk.download('punkt', quiet=True)
    except Exception:
        pass

# A standard nutritional dictionary for NLP lookup (Calories per unit/serving)
NUTRITION_DATABASE = {
    "apple": {"calories": 95, "unit": "item"},
    "banana": {"calories": 105, "unit": "item"},
    "orange": {"calories": 60, "unit": "item"},
    "milk": {"calories": 120, "unit": "cup"},
    "egg": {"calories": 78, "unit": "item"},
    "bread": {"calories": 80, "unit": "slice"},
    "chicken breast": {"calories": 165, "unit": "100g"},
    "rice": {"calories": 200, "unit": "cup"},
    "salad": {"calories": 120, "unit": "bowl"},
    "burger": {"calories": 600, "unit": "item"},
    "pizza": {"calories": 285, "unit": "slice"},
    "coffee": {"calories": 5, "unit": "cup"},
    "salmon": {"calories": 200, "unit": "100g"},
    "potato": {"calories": 130, "unit": "item"},
    "yogurt": {"calories": 120, "unit": "cup"},
    "cheese": {"calories": 110, "unit": "slice"},
    "oatmeal": {"calories": 150, "unit": "cup"},
    "steak": {"calories": 300, "unit": "100g"},
    "cookie": {"calories": 150, "unit": "item"},
    "protein shake": {"calories": 220, "unit": "shake"},
    "avocado": {"calories": 240, "unit": "item"},
    "french fries": {"calories": 365, "unit": "serving"},
    "soda": {"calories": 150, "unit": "can"},
    "donut": {"calories": 250, "unit": "item"},
    "sandwich": {"calories": 350, "unit": "item"},
    "soup": {"calories": 150, "unit": "bowl"},
    "pasta": {"calories": 300, "unit": "plate"},
    "sushi": {"calories": 50, "unit": "piece"},
    "taco": {"calories": 200, "unit": "item"}
}

# Number words mapping
NUMBER_WORDS = {
    "a": 1.0, "an": 1.0, "one": 1.0, "two": 2.0, "three": 3.0, 
    "four": 4.0, "five": 5.0, "six": 6.0, "seven": 7.0, 
    "eight": 8.0, "nine": 9.0, "ten": 10.0, "half": 0.5,
    "couple": 2.0, "few": 3.0, "several": 4.0, "some": 2.0
}

def clean_text(text: str) -> str:
    return text.lower().strip()

def tokenize_text(text: str) -> list:
    cleaned = clean_text(text)
    try:
        # Try using NLTK
        tokens = nltk.word_tokenize(cleaned)
    except Exception:
        # Fallback to regex tokenization
        tokens = re.findall(r'\b\w+\b', cleaned)
    return tokens

def parse_food_log(text: str) -> tuple[list[dict], float]:
    """
    Parses food log inputs like: "I had 2 apples and a cup of milk for breakfast"
    Returns a list of parsed food items (name, quantity, unit, calories) and total calories.
    """
    cleaned = clean_text(text)
    # Split text by common separators to find separate food item clauses
    clauses = re.split(r'\band\b|\bthen\b|,|\bwith\b|\bplus\b|\balso\b', cleaned)
    
    parsed_items = []
    total_calories = 0.0
    
    for clause in clauses:
        clause = clause.strip()
        if not clause:
            continue
            
        # Try to find quantity (digits or number words)
        quantity = 1.0
        unit = "serving"
        
        # Look for numbers
        num_match = re.search(r'\b(\d+(?:\.\d+)?)\b', clause)
        if num_match:
            quantity = float(num_match.group(1))
            # Remove the number from clause to avoid interfering with food matching
            clause = clause.replace(num_match.group(1), "", 1)
        else:
            # Check for text numbers
            words = clause.split()
            for word in words:
                if word in NUMBER_WORDS:
                    quantity = NUMBER_WORDS[word]
                    clause = clause.replace(word, "", 1)
                    break
        
        # Check for container/unit words e.g., "cup", "bowl", "slice", "plate", "glass", "can", "piece"
        unit_match = re.search(r'\b(cup|bowl|slice|plate|glass|can|piece|serving|grams|g|bowl of|cup of|slice of|glass of|can of)\b', clause)
        if unit_match:
            unit = unit_match.group(1).replace(" of", "")
            clause = clause.replace(unit_match.group(0), "", 1)
            
        # Re-tokenize the remaining clause to look for the food item
        tokens = tokenize_text(clause)
        # Filter out common stop words/verbs
        stop_words = {"i", "had", "ate", "drank", "have", "eat", "drink", "for", "breakfast", "lunch", "dinner", "snack", "my", "some", "the", "of", "a", "an"}
        food_tokens = [t for t in tokens if t not in stop_words]
        
        if not food_tokens:
            continue
            
        # Reconstruct potential food names of varying length (unigrams, bigrams)
        potential_names = []
        if len(food_tokens) >= 2:
            potential_names.append(" ".join(food_tokens[:2]))
        potential_names.append(food_tokens[0])
        
        # Try to match the food item with our database
        matched_food = None
        best_match_ratio = 0.0
        
        for name in potential_names:
            # Direct match
            if name in NUTRITION_DATABASE:
                matched_food = name
                break
                
            # Direct singular match (e.g. apples -> apple)
            singular = name.rstrip('s')
            if singular in NUTRITION_DATABASE:
                matched_food = singular
                break
                
            # Fuzzy match
            matches = difflib.get_close_matches(name, NUTRITION_DATABASE.keys(), n=1, cutoff=0.6)
            if matches:
                matched_food = matches[0]
                break
                
        if matched_food:
            db_item = NUTRITION_DATABASE[matched_food]
            calories = db_item["calories"] * quantity
            parsed_items.append({
                "food_name": matched_food.capitalize(),
                "quantity": quantity,
                "unit": db_item["unit"] if unit == "serving" else unit,
                "calories": calories
            })
            total_calories += calories
        else:
            # If not in our database, assign a standard estimate of 150 calories per serving
            unknown_food = " ".join(food_tokens).capitalize()
            calories = 150.0 * quantity
            parsed_items.append({
                "food_name": unknown_food,
                "quantity": quantity,
                "unit": unit,
                "calories": calories
            })
            total_calories += calories
            
    return parsed_items, total_calories

def parse_search_query(query: str) -> dict:
    """
    Parses a natural query for nearby places recommendations like:
    "Show me healthy places in Westside under 15 dollars"
    Returns a dictionary of structured filters:
    {
        "healthiness": "healthy" | "unhealthy" | "both",
        "budget": float or None,
        "neighborhood": str or None
    }
    """
    cleaned = clean_text(query)
    
    # Check healthiness preferences
    healthiness = "both"
    if any(word in cleaned for word in ["healthy", "diet", "green", "fit", "clean", "low cal"]):
        healthiness = "healthy"
    elif any(word in cleaned for word in ["unhealthy", "junk", "cheat", "fatty", "sweet", "fast food"]):
        healthiness = "unhealthy"
        
    # Check budget
    budget = None
    # Matches patterns like "under 15", "under $15", "less than 15", "budget of 15", "15 dollars", "15 bucks"
    budget_match = re.search(r'\b(?:under|less than|below|budget of|max|maximum|\$)\s*(\d+(?:\.\d+)?)\b', cleaned)
    if not budget_match:
        budget_match = re.search(r'\b(\d+(?:\.\d+)?)\s*(?:dollars|bucks|usd)\b', cleaned)
        
    if budget_match:
        budget = float(budget_match.group(1))
        
    # Check neighborhood
    neighborhoods = ["downtown", "midtown", "westside", "eastside", "suburbs"]
    neighborhood = None
    for nh in neighborhoods:
        if nh in cleaned:
            neighborhood = nh.capitalize()
            break
            
    return {
        "healthiness": healthiness,
        "budget": budget,
        "neighborhood": neighborhood
    }
