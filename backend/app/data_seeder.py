from backend.app.database import get_db_connection

def seed_data():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if venues already exist
    cursor.execute("SELECT COUNT(*) FROM venues")
    if cursor.fetchone()[0] > 0:
        print("Database already contains data. Skipping seeding.")
        conn.close()
        return

    print("Seeding FitTrack database with venues and menus...")
    
    # 1. Add Venues
    venues = [
        # (name, neighborhood, latitude, longitude, category)
        ("Green Garden Café", "Downtown", 37.7879, -122.4074, "Healthy Cafe"),
        ("Bacon & Burger Shack", "Downtown", 37.7850, -122.4090, "Fast Food"),
        ("Vitality Bowl Juicery", "Midtown", 37.7749, -122.4194, "Juice Bar"),
        ("Bella Italia Pizzeria", "Midtown", 37.7765, -122.4220, "Italian"),
        ("Westside Grill & Bistro", "Westside", 37.7699, -122.4468, "Bistro"),
        ("Taco Fiesta", "Eastside", 37.7895, -122.3942, "Mexican")
    ]
    
    cursor.executemany("""
    INSERT INTO venues (name, neighborhood, latitude, longitude, category)
    VALUES (?, ?, ?, ?, ?)
    """, venues)
    
    conn.commit()
    
    # Get IDs of inserted venues
    cursor.execute("SELECT id, name FROM venues")
    venue_map = {row["name"]: row["id"] for row in cursor.fetchall()}
    
    # 2. Add Menu Items for each venue
    # (venue_id, name, price, calories, is_healthy, category)
    menu_items = []
    
    # Green Garden Café (ID 1)
    g_id = venue_map["Green Garden Café"]
    menu_items.extend([
        (g_id, "Quinoa Protein Salad", 13.50, 380, 1, "Salads"),
        (g_id, "Avocado Green Toast", 9.00, 290, 1, "Breakfast"),
        (g_id, "Grilled Tofu Bowl", 14.00, 420, 1, "Bowls"),
        (g_id, "Fresh Berry Smoothie", 7.50, 180, 1, "Drinks"),
        (g_id, "Creamy Pesto Pasta", 16.00, 720, 0, "Pasta"), # Unhealthy
        (g_id, "Chocolate Fudge Brownie", 5.50, 480, 0, "Dessert") # Unhealthy
    ])
    
    # Bacon & Burger Shack (ID 2)
    b_id = venue_map["Bacon & Burger Shack"]
    menu_items.extend([
        (b_id, "Double Bacon Cheeseburger", 11.99, 850, 0, "Burgers"),
        (b_id, "Large Crispy French Fries", 4.50, 450, 0, "Sides"),
        (b_id, "Chocolate Peanut Butter Shake", 6.50, 750, 0, "Drinks"),
        (b_id, "Loaded Cheese Nachos", 9.99, 920, 0, "Sides"),
        (b_id, "Grilled Chicken Sandwich", 9.50, 420, 1, "Burgers"), # Healthy
        (b_id, "Garden Side Salad", 5.00, 120, 1, "Sides") # Healthy
    ])
    
    # Vitality Bowl Juicery (ID 3)
    v_id = venue_map["Vitality Bowl Juicery"]
    menu_items.extend([
        (v_id, "Signature Acai Bowl", 12.00, 360, 1, "Bowls"),
        (v_id, "Green Detox Juice", 8.00, 120, 1, "Drinks"),
        (v_id, "Protein Power Oatmeal Bowl", 10.50, 410, 1, "Breakfast"),
        (v_id, "Ginger Cayenne Wellness Shot", 4.00, 15, 1, "Drinks"),
        (v_id, "Peanut Butter Cocoa Bowl", 13.50, 780, 0, "Bowls") # Unhealthy (high sugar/fat)
    ])
    
    # Bella Italia Pizzeria (ID 4)
    i_id = venue_map["Bella Italia Pizzeria"]
    menu_items.extend([
        (i_id, "Pepperoni Pizza Slice", 4.50, 380, 0, "Pizza"),
        (i_id, "Whole Cheese Pizza", 18.00, 1920, 0, "Pizza"),
        (i_id, "Garlic Knots with Marinara (4)", 6.00, 480, 0, "Sides"),
        (i_id, "Italian Meatball Sub", 12.50, 790, 0, "Sandwiches"),
        (i_id, "Minestrone Vegetable Soup", 7.00, 150, 1, "Sides"), # Healthy
        (i_id, "Mediterranean Greek Salad", 10.50, 280, 1, "Salads") # Healthy
    ])
    
    # Westside Grill & Bistro (ID 5)
    w_id = venue_map["Westside Grill & Bistro"]
    menu_items.extend([
        (w_id, "Pan-Seared Salmon Fillet", 24.00, 450, 1, "Entrees"),
        (w_id, "Truffle Grilled Asparagus", 8.00, 95, 1, "Sides"),
        (w_id, "Quinoa & Roasted Veggie Plate", 16.00, 340, 1, "Entrees"),
        (w_id, "Flame-Grilled Ribeye Steak", 29.00, 980, 0, "Entrees"), # Unhealthy
        (w_id, "New York Style Cheesecake", 8.50, 620, 0, "Dessert") # Unhealthy
    ])
    
    # Taco Fiesta (ID 6)
    t_id = venue_map["Taco Fiesta"]
    menu_items.extend([
        (t_id, "Grilled Fish Taco", 3.75, 160, 1, "Tacos"),
        (t_id, "Chicken Fajita Salad", 11.50, 390, 1, "Salads"),
        (t_id, "Black Beans & Rice Cup", 4.00, 180, 1, "Sides"),
        (t_id, "Deep-Fried Beef Chimichanga", 12.99, 890, 0, "Entrees"),
        (t_id, "Loaded Steak Quesadilla", 11.00, 760, 0, "Entrees"),
        (t_id, "Crispy Churros (3)", 5.00, 420, 0, "Dessert")
    ])
    
    cursor.executemany("""
    INSERT INTO menu_items (venue_id, name, price, calories, is_healthy, category)
    VALUES (?, ?, ?, ?, ?, ?)
    """, menu_items)
    
    conn.commit()
    conn.close()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    # If run directly, connect and seed
    import sys
    import os
    # Add project root to path
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
    seed_data()
