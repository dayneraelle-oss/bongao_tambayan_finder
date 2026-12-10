"""Seed the Bongao Tambayan Finder demo database.

Usage:
    python seed.py            # seed only when the database is empty
    python seed.py --reset    # wipe and re-seed everything

Demo accounts:
    admin@tambayan.local / admin123
    owner@tambayan.local / owner123
    user@tambayan.local  / user123
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from database.connection import db
from models.business import Business
from models.favorite import Favorite
from models.post import Post, PostComment, PostLike
from models.product import Product
from models.review import Review
from models.user import User

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

SPOTS = [
    {
        "name": "Bongao Sunset View Deck",
        "category": "viewpoint",
        "barangay": "Poblacion",
        "description": "The best spot to watch the sun melt into the Sulu Sea. "
                       "Wooden benches, gentle sea breeze, and a view of Bud Bongao.",
        "address": "Coastal Road, Poblacion, Bongao",
        "contact": "0917-100-0001",
        "opening_hours": "4:00 PM - 9:00 PM",
        "price_range": "₱",
        "latitude": 5.0317, "longitude": 119.7710,
        "amenities": ["sunset-view", "sea-view", "outdoor", "parking"],
    },
    {
        "name": "Kape sa Dalampasigan",
        "category": "cafe",
        "barangay": "Simandagit",
        "description": "Beachside coffee kiosk serving brewed local coffee, "
                       "iced lattes, and native kakanin while you watch the sunset.",
        "address": "Simandagit Beach, Bongao",
        "contact": "0917-100-0002",
        "opening_hours": "6:00 AM - 10:00 PM",
        "price_range": "₱₱",
        "latitude": 5.0271, "longitude": 119.7683,
        "amenities": ["coffee", "sunset-view", "sea-view", "wifi", "outdoor",
                       "pet-friendly"],
    },
    {
        "name": "Tawi-Tawi Seafood House",
        "category": "restaurant",
        "barangay": "Poblacion",
        "description": "Fresh catch of the day grilled to order. Try the "
                       "sutla, kinilaw, and grilled lobster with native sambal.",
        "address": "Rizal Street, Poblacion, Bongao",
        "contact": "0917-100-0003",
        "opening_hours": "10:00 AM - 10:00 PM",
        "price_range": "₱₱₱",
        "latitude": 5.0299, "longitude": 119.7732,
        "amenities": ["seafood", "aircon", "family-friendly", "delivery",
                       "takeout", "restroom"],
    },
    {
        "name": "Acoustic Nights Cafe",
        "category": "cafe",
        "barangay": "Poblacion",
        "description": "Coffee and live acoustic sets every Friday and Saturday. "
                       "Open-mic nights for local artists and students.",
        "address": "Datu Halun Street, Poblacion, Bongao",
        "contact": "0917-100-0004",
        "opening_hours": "3:00 PM - 12:00 AM",
        "price_range": "₱₱",
        "latitude": 5.0308, "longitude": 119.7721,
        "amenities": ["acoustic", "coffee", "wifi", "aircon", "power-outlets",
                       "study-friendly"],
    },
    {
        "name": "Bud Bongao Basecamp Cafe",
        "category": "cafe",
        "barangay": "Malassa",
        "description": "Trailhead cafe for hikers heading up Bud Bongao. "
                       "Coffee, sandwiches, and a shaded rest area.",
        "address": "Bud Bongao Trailhead, Malassa, Bongao",
        "contact": "0917-100-0005",
        "opening_hours": "5:00 AM - 6:00 PM",
        "price_range": "₱",
        "latitude": 5.0104, "longitude": 119.7902,
        "amenities": ["coffee", "outdoor", "parking", "family-friendly",
                       "restroom"],
    },
    {
        "name": "Lamion Beach Kubo",
        "category": "beach",
        "barangay": "Lamion",
        "description": "Family-friendly white sand cove with rentable kubo "
                       "cottages, calm shallow water, and sunset views.",
        "address": "Lamion Beach, Bongao",
        "contact": "0917-100-0006",
        "opening_hours": "6:00 AM - 7:00 PM",
        "price_range": "₱₱",
        "latitude": 5.0452, "longitude": 119.7640,
        "amenities": ["beachfront", "sunset-view", "kubo", "outdoor",
                       "family-friendly", "parking", "restroom"],
    },
    {
        "name": "Sanga-Sanga Sea Breeze Grill",
        "category": "restaurant",
        "barangay": "Sanga-Sanga",
        "description": "Open-air grill on the Sanga-Sanga shoreline known for "
                       "seafood platters and fresh coconuts.",
        "address": "Sanga-Sanga Coastal Road, Bongao",
        "contact": "0917-100-0007",
        "opening_hours": "11:00 AM - 9:00 PM",
        "price_range": "₱₱",
        "latitude": 5.0508, "longitude": 119.7831,
        "amenities": ["seafood", "sea-view", "outdoor", "family-friendly",
                       "parking"],
    },
    {
        "name": "Poblacion Milk Tea Hub",
        "category": "milk-tea",
        "barangay": "Poblacion",
        "description": "Air-conditioned milk tea shop with board games, fast "
                       "Wi-Fi, and power outlets for students.",
        "address": "2nd Floor, Bongao Commercial Center, Poblacion",
        "contact": "0917-100-0008",
        "opening_hours": "9:00 AM - 10:00 PM",
        "price_range": "₱",
        "latitude": 5.0294, "longitude": 119.7718,
        "amenities": ["wifi", "aircon", "study-friendly", "power-outlets",
                       "takeout", "delivery"],
    },
    {
        "name": "Bongao Market Eatery",
        "category": "carinderia",
        "barangay": "Poblacion",
        "description": "Budget home-cooked meals near the public market. "
                       "Serves fresh fish, chicken adobo, and local vegetables.",
        "address": "Bongao Public Market, Poblacion, Bongao",
        "contact": "0917-100-0009",
        "opening_hours": "5:30 AM - 8:00 PM",
        "price_range": "₱",
        "latitude": 5.0298, "longitude": 119.7740,
        "amenities": ["takeout", "family-friendly", "restroom", "seafood"],
    },
    {
        "name": "Bakeshop ni Nanay",
        "category": "bakeshop",
        "barangay": "Tubig Boh",
        "description": "Fresh pandesal, ensaymada, and local coffee every "
                       "morning. Perfect quick tambayan before work.",
        "address": "Tubig Boh Road, Bongao",
        "contact": "0917-100-0010",
        "opening_hours": "5:00 AM - 8:00 PM",
        "price_range": "₱",
        "latitude": 5.0252, "longitude": 119.7695,
        "amenities": ["coffee", "takeout", "family-friendly"],
    },
    {
        "name": "Tubig Tanah Mangrove Park",
        "category": "park",
        "barangay": "Tubig Tanah",
        "description": "Shaded mangrove boardwalk and picnic ground. A quiet "
                       "green escape for families and birdwatchers.",
        "address": "Tubig Tanah Mangrove Area, Bongao",
        "contact": "0917-100-0011",
        "opening_hours": "6:00 AM - 6:00 PM",
        "price_range": "₱",
        "latitude": 5.0203, "longitude": 119.7792,
        "amenities": ["outdoor", "family-friendly", "parking", "restroom",
                       "pet-friendly"],
    },
    {
        "name": "Pag-asa Hill Viewpoint",
        "category": "viewpoint",
        "barangay": "Pag-asa",
        "description": "Hilltop viewpoint overlooking Bongao town, the airport, "
                       "and the sea. Best at golden hour.",
        "address": "Pag-asa Hill, Bongao",
        "contact": "0917-100-0012",
        "opening_hours": "24 hours",
        "price_range": "₱",
        "latitude": 5.0351, "longitude": 119.7809,
        "amenities": ["sunset-view", "sea-view", "outdoor", "parking"],
    },
]

IMAGES = [
    "uploads/business_images/20261009045702_copilot-20260909-173456_8189ed.png",
    "uploads/business_images/20261009045750_copilot-20260909-173456_ae7f50.png",
]


def _user(name, email, password, role):
    user = User(name=name, email=email, role=role, email_verified=True)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()
    return user


def seed(reset=False):
    app = create_app(BASE_DIR)
    with app.app_context():
        if reset:
            db.drop_all()
            db.create_all()
        elif Business.query.count() or User.query.count():
            print("Database already has data. Use 'python seed.py --reset' to re-seed.")
            return

        admin = _user("System Admin", "admin@tambayan.local", "admin123", "admin")
        owner1 = _user("Amina Jalil", "owner@tambayan.local", "owner123", "owner")
        owner2 = _user("Jomar Salih", "jomar@tambayan.local", "owner123", "owner")
        owner3 = _user("Nurhana Ismael", "nurhana@tambayan.local", "owner123", "owner")
        user1 = _user("Rafael Tan", "user@tambayan.local", "user123", "user")
        user2 = _user("Sitti Amina", "sitti@tambayan.local", "user123", "user")
        user3 = _user("Mark Villar", "mark@tambayan.local", "user123", "user")
        db.session.flush()

        owners = [owner1, owner2, owner3]
        businesses = []
        for i, spot in enumerate(SPOTS):
            data = dict(spot)
            amenities = data.pop("amenities")
            b = Business(owner_id=owners[i % len(owners)].id,
                         municipality="Bongao",
                         is_approved=True,
                         is_verified=i % 3 != 1,
                         amenities=json.dumps(amenities),
                         **data)
            if i < len(IMAGES):
                b.image = IMAGES[i]
            db.session.add(b)
            businesses.append(b)
        db.session.flush()

        menu = [
            (businesses[1], "Brewed Barako", 45, "Local dark roast"),
            (businesses[1], "Iced Spanish Latte", 95, "Creamy and sweet"),
            (businesses[1], "Native Kakanin Plate", 70, "Assorted rice cakes"),
            (businesses[2], "Grilled Lobster (250g)", 650, "With garlic butter"),
            (businesses[2], "Kinilaw na Tuna", 180, "Fresh catch, citrus-cured"),
            (businesses[2], "Sutla de Tawi-Tawi", 150, "Creamy seafood soup"),
            (businesses[3], "Acoustic Night Iced Tea", 75, "House blend"),
            (businesses[3], "Carbonara", 140, "Creamy pasta"),
            (businesses[4], "Trail Coffee", 40, "For the hike up Bud Bongao"),
            (businesses[5], "Kubo Rental (Day)", 300, "Good for 6 people"),
            (businesses[5], "Grilled Fish Platter", 350, "Good for 4"),
            (businesses[7], "Wintermelon Milk Tea", 65, "Large, 50% sugar"),
            (businesses[7], "Chicken Poppers", 85, "With rice"),
            (businesses[9], "Pandesal (6 pcs)", 30, "Fresh from the oven"),
        ]
        for b, name, price, desc in menu:
            db.session.add(Product(business_id=b.id, name=name,
                                   price=float(price), description=desc))

        reviews = [
            (user1, businesses[0], 5, "Best sunset in Bongao! Go around 5:30 PM."),
            (user2, businesses[1], 5, "Coffee + sea view = perfect tambayan."),
            (user3, businesses[1], 4, "Great vibe, but bring mosquito repellent."),
            (user1, businesses[2], 5, "Freshest seafood I have had in Tawi-Tawi."),
            (user2, businesses[3], 5, "Friday acoustic night is a must-try."),
            (user3, businesses[4], 4, "Perfect pre-hike stop. Friendly staff."),
            (user1, businesses[5], 5, "Clean beach and affordable kubo."),
            (user2, businesses[6], 4, "Seafood platter is good for sharing."),
            (user3, businesses[7], 5, "Fast Wi-Fi. I finished my thesis here."),
            (user1, businesses[8], 4, "Cheap and filling local food."),
            (user2, businesses[9], 5, "Warm pandesal every morning!"),
            (user3, businesses[10], 4, "Peaceful place for a family picnic."),
            (user1, businesses[11], 5, "Sunset from Pag-asa Hill is unreal."),
        ]
        for u, b, rating, comment in reviews:
            db.session.add(Review(user_id=u.id, business_id=b.id,
                                  rating=rating, comment=comment))

        for u, b in [(user1, businesses[0]), (user1, businesses[2]),
                     (user2, businesses[1]), (user2, businesses[5]),
                     (user3, businesses[3]), (user3, businesses[7])]:
            db.session.add(Favorite(user_id=u.id, business_id=b.id))

        posts = [
            (businesses[1], owner1, "Sunset is extra golden today. Come by!"),
            (businesses[2], owner1, "Fresh lobster just arrived this morning."),
            (businesses[3], owner1, "Acoustic night this Friday at 8 PM!"),
            (businesses[5], owner2, "New kubo cottages now available for booking."),
            (businesses[7], owner3, "New wintermelon flavor now available."),
        ]
        for b, owner, caption in posts:
            db.session.add(Post(business_id=b.id, user_id=owner.id,
                                caption=caption))

        db.session.flush()

        from services import business_service
        for b in businesses:
            business_service.recalc_rating(b.id)
            business_service.recalc_favorites(b.id)

        db.session.commit()
        print("Seed complete.")
        print("  Admin:  admin@tambayan.local / admin123")
        print("  Owner:  owner@tambayan.local / owner123")
        print("  User:   user@tambayan.local / user123")
        print(f"  {len(businesses)} spots, {len(menu)} menu items, "
              f"{len(reviews)} reviews, {len(posts)} posts.")


if __name__ == "__main__":
    seed(reset="--reset" in sys.argv)
