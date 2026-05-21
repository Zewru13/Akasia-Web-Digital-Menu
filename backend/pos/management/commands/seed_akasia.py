"""Load demo categories, menu items, and staff (2 cashiers, kitchen, admin)."""

from decimal import Decimal
from django.core.management.base import BaseCommand

from pos.models import Category, MenuItem, User


def dish(name, desc, price):
    return {
        "name": name,
        "description": desc,
        "price": Decimal(str(price))
    }


class Command(BaseCommand):
    help = "Seed AKASIA demo data (SAFE VERSION)"

    def handle(self, *args, **options):

        # -----------------------
        # USERS (SAFE INIT ONLY)
        # -----------------------
        if not User.objects.filter(employee_id="ADM001").exists():
            users = [
                ("ADM001", "System Admin", User.Role.ADMIN, "admin123"),
                ("CSH001", "Cashier One", User.Role.CASHIER, "cashier123"),
                ("CSH002", "Cashier Two", User.Role.CASHIER, "cashier123"),
                ("KIT001", "Kitchen Lead", User.Role.KITCHEN, "kitchen123"),
            ]

            for eid, name, role, pwd in users:
                u = User(employee_id=eid, full_name=name, role=role)
                u.set_password(pwd)
                if role == User.Role.ADMIN:
                    u.is_staff = True
                    u.is_superuser = True
                u.save()

            self.stdout.write(self.style.SUCCESS("Users created"))
        else:
            self.stdout.write("Users already exist — skipping.")

        # -----------------------
        # CATEGORY DEFINITIONS
        # -----------------------
        cats_spec = [
            ("Meals", "meals", self._combo_meals()),
            ("Combo Meals", "combo", self._combo_only_10_filipino_dishes()),
            ("Drinks", "drinks", self._drinks_ph()),
            ("Desserts", "desserts", self._desserts_ph()),
            ("Breakfast", "breakfast", self._breakfast()),

            # 🔥 FIXED SLUG (IMPORTANT)
            ("Akasia Espesyal", "espesyal", self._akasia_especial_10_dishes()),
        ]

        allowed_slugs = {slug for _, slug, _ in cats_spec}

        Category.objects.exclude(slug__in=allowed_slugs).update(is_active=False)

        # -----------------------
        # CATEGORY + ITEMS UPSERT
        # -----------------------
        order = 0

        for label, slug, items in cats_spec:
            order += 1

            cat, _ = Category.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": label,
                    "display_order": order,
                    "is_active": True,
                }
            )

            # ❌ NO DELETE (FIXED)
            for i, row in enumerate(items):
                MenuItem.objects.update_or_create(
                    category=cat,
                    name=row["name"],
                    defaults={
                        "description": row["description"],
                        "price": row["price"],
                        "display_order": i,
                        "is_available": True,
                    }
                )

            count = MenuItem.objects.filter(category=cat).count()
            self.stdout.write(f"Seeded {cat.name} ({count} items)")

        self.stdout.write(self.style.SUCCESS("DONE ✔"))

    def _combo_meals(self):
        """Combo plates and classic Filipino mains - all meals in one category."""
        rows = [
            # Combo plates: main + rice / sides / drink style (12)
            ("Tapsilog Combo", "Beef tapa, garlic fried rice, sunny egg, vinegar dip", 189),
            ("Tocilog Combo", "Sweet cured pork, sinangag, egg, tomato atchara", 175),
            ("Longsilog Combo", "Skinless longganisa, fried rice, egg, spiced vinegar", 165),
            ("Inasal Combo", "Chicken inasal quarter, Java rice, atchara, chicken oil", 220),
            ("Sisig + Rice Combo", "Sizzling pork sisig on rice with calamansi and chili", 195),
            ("Lechon Kawali Combo", "Crispy belly, steamed rice, mang tomas, pickled papaya", 210),
            ("Kare-Kare Combo", "Oxtail & tripe stew, bagoong alamang, plain rice", 235),
            ("Bulalo Combo", "Beef shank soup, corn, pechay, plain rice, patis dip", 245),
            ("Bicol Express Combo", "Spicy pork coconut stew, rice, side of salted egg", 195),
            ("Pancit + Lumpia Combo", "Pancit canton guisado, 3 Shanghai lumpia, calamansi", 165),
            ("Bangus Combo", "Boneless daing na bangus, garlic rice, ensalada", 185),
            ("Crispy Pata Solo Combo", "Crispy pata knuckle, rice, soy-vinegar dip, pickled veg", 265),
            # Classic Filipino mains (12)
            ("Chicken Adobo", "Chicken braised in soy, vinegar, garlic, and bay leaves", 165),
            ("Pork Sinigang", "Tamarind soup with pork ribs, kangkong, labanos, sitaw", 185),
            ("Beef Kare-Kare", "Oxtail in annatto peanut sauce with vegetables", 220),
            ("Lechon Kawali", "Deep-fried pork belly with liver sauce", 195),
            ("Crispy Pata", "Whole pork leg deep-fried until crackling", 450),
            ("Sisig Kapampangan", "Chopped pork face and ears on sizzling plate with egg", 175),
            ("Bulalo Tagalog", "Marrow-rich beef shank soup with corn and vegetables", 240),
            ("Bicol Express", "Pork stewed in coconut milk, shrimp paste, and siling labuyo", 185),
            ("Pinakbet Ilocano", "Vegetables with bagnet and bagoong isda", 165),
            ("Grilled Liempo", "Marinated pork belly inasal-style with toyomansi", 175),
            ("Kalderetang Kambing", "Goat stew in tomato sauce with olives and cheese", 210),
            ("Dinuguan at Puto", "Pork blood stew paired with steamed rice puto", 155),
            # 10 additional Filipino dishes
            ("Lapu-Lapu Fillet", "Flaky white fish fillet, fried golden with lemon butter", 225),
            ("Tilapia Escabeche", "Whole fried tilapia in sweet-sour sauce with pineapple", 195),
            ("Baked Milkfish", "Bangus na inihaw, buttered and served with rice", 215),
            ("Pork Barbecue Skewers", "Grilled pork shoulder with brown sugar and soy glaze", 160),
            ("Chicken Inasal", "Charcoal-grilled marinated chicken with garlic rice", 185),
            ("Corned Beef Ginisang Repolyo", "Canned corned beef stir-fried with cabbage", 140),
            ("Beef Nilaga", "Boiled beef with potatoes, cabbage, and clear broth", 180),
            ("Afritada", "Meat stew with potatoes, peas, and carrots in tomato sauce", 170),
            ("Ginataan na Isda", "Fish in rich coconut curry with vegetables", 205),
            ("Lumpiang Ubod", "Spring rolls filled with heart of palm, shrimp, and chicken", 120),
        ]
        return [dish(n, d, p) for n, d, p in rows]

    def _drinks_ph(self):
        """Filipino beverages and coolers."""
        rows = [
            ("Sago't Gulaman", "Brown sugar syrup, tapioca pearls, gelatin, crushed ice", 55),
            ("Buko Juice", "Fresh young coconut water and meat, chilled", 60),
            ("Calamansi Juice", "Philippine limeade, lightly sweetened", 45),
            ("Salabat", "Hot ginger tea — soothing and traditional", 35),
            ("Mango Shake", "Carabao mango blended with milk and ice", 95),
            ("Avocado Shake", "Ripe avocado, milk, and sugar blended smooth", 95),
            ("Barako Coffee", "Strong Batangas liberica brew, hot or iced", 50),
            ("Kapeng Barako Iced", "Iced barako with muscovado", 55),
            ("Pan de Coco Iced Tea", "Brewed black tea with calamansi twist", 45),
            ("Guyabano Smoothie", "Soursop fruit blended creamy", 85),
            ("Melon Juice", "Cantaloupe strips in cold syrup water", 50),
            ("Taho (Warm)", "Silken tofu, arnibal syrup, sago pearls — morning classic", 40),
        ]
        return [dish(n, d, p) for n, d, p in rows]

    def _desserts_ph(self):
        """Filipino sweets and merienda desserts."""
        rows = [
            ("Halo-Halo Espesyal", "Shaved ice, leche flan, ube, langka, beans, macapuno, milk", 125),
            ("Leche Flan", "Caramel custard — creamy Filipino-style", 75),
            ("Turon de Langka", "Banana and jackfruit spring rolls with caramel", 65),
            ("Bibingka Galapong", "Rice cake baked with salted egg and keso", 70),
            ("Puto Bumbong", "Purple sticky rice with butter, coconut, muscovado", 80),
            ("Cassava Cake", "Grated cassava, coconut milk, cheese topping", 70),
            ("Ube Halaya", "Purple yam jam — rich and dense", 85),
            ("Mango Graham Float", "Layers of mango, cream, and graham crackers", 110),
            ("Buko Pandan", "Young coconut strips, pandan jelly, cream", 85),
            ("Banana Cue", "Caramelized saba bananas on skewers", 45),
            ("Kutsinta", "Steamed brown rice cake with grated coconut", 50),
            ("Sapin-Sapin", "Layered glutinous rice colors with coconut", 55),
        ]
        return [dish(n, d, p) for n, d, p in rows]

    def _combo_only_10_filipino_dishes(self):
        """Exactly 10 additional Filipino dishes for the extra 'Meals' tab."""
        rows = [
            ("Lapu-Lapu Fillet", "Flaky white fish fillet, fried golden with lemon butter", 225),
            ("Tilapia Escabeche", "Whole fried tilapia in sweet-sour sauce with pineapple", 195),
            ("Baked Milkfish", "Bangus na inihaw, buttered and served with rice", 215),
            ("Pork Barbecue Skewers", "Grilled pork shoulder with brown sugar and soy glaze", 160),
            ("Chicken Inasal", "Charcoal-grilled marinated chicken with garlic rice", 185),
            ("Corned Beef Ginisang Repolyo", "Canned corned beef stir-fried with cabbage", 140),
            ("Beef Nilaga", "Boiled beef with potatoes, cabbage, and clear broth", 180),
            ("Afritada", "Meat stew with potatoes, peas, and carrots in tomato sauce", 170),
            ("Ginataan na Isda", "Fish in rich coconut curry with vegetables", 205),
            ("Lumpiang Ubod", "Spring rolls filled with heart of palm, shrimp, and chicken", 120),
        ]
        return [dish(n, d, p) for n, d, p in rows]

    def _akasia_especial_10_dishes(self):
        """Exactly 10 'Akasia Espesyal' menu items."""
        rows = [
            ("Crispy Tawilis", "Crispy silver fish, garlic butter glaze, calamansi", 170),
            ("Sinigang sa Bayabas", "Tart guava sinigang with shrimp and vegetables", 210),
            ("Bicol Laing Bowl", "Coconut-braised taro leaves with pork, chili kick", 185),
            ("Adobong Pusit", "Ink and vinegar adobo with garlic rice", 195),
            ("Sisig Sampler", "Pork sisig trio with egg and calamansi", 240),
            ("Mango Sticky Rice", "Thai-style mango sticky rice with coconut cream", 110),
            ("Ube Cheesecake Bar", "Creamy ube cheesecake bar, graham crust", 95),
            ("Lechon Mayo Wrap", "Lechon with mayo sauce in a hearty wrap", 220),
            ("Garlic Butter Shrimp", "Sizzling shrimp in garlic butter and herbs", 260),
            ("Chocolate Kutsinta", "Steamed kutsinta with chocolate-sugar topping", 65),
        ]
        return [dish(n, d, p) for n, d, p in rows]

    def _breakfast(self):
        """Filipino breakfast dishes — morning favorites."""
        rows = [

            ("Tapsilog", "Beef tapa, garlic fried rice, sunny side-up egg, vinegar dip", 145),
            ("Tocilog", "Sweet cured pork, sinangag rice, egg, tomato atchara", 135),
            ("Longsilog", "Skinless longganisa sausage, fried rice, egg, spiced vinegar", 130),
            ("Corned Beef Sinigang", "Canned corned beef with rice and fried egg, savory", 120),
            ("Bagnet & Rice", "Crispy deep-fried pork belly, rice, fried egg, garlic vinegar", 155),
            ("Adobong Manok Breakfast", "Chicken adobo with garlic rice and fried egg", 150),
            ("Bangsilog", "Boneless daing na bangus, garlic rice, egg, ensalada", 140),
            ("Tocino & Scrambled Eggs", "Sweet pork tocino with scrambled eggs and rice", 125),
            ("Champorado with Dried Fish", "Sweet rice porridge with tuyo dried fish on the side", 95),
            ("Pandesal & Kesong Puti", "Freshly baked pandesal with soft white cheese spread", 85),
            ("Tapa with Garlic Rice", "Thin beef tapa, sinangag rice, sunny egg, calamansi", 140),
            ("Fried Tilapia Breakfast", "Whole fried tilapia with garlic rice and fried egg", 155),
        ]
        return [dish(n, d, p) for n, d, p in rows]
