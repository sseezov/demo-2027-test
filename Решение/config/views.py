from pathlib import Path

from django.conf import settings
from django.db import connection
from django.shortcuts import render

PRODUCT_IMAGES = settings.BASE_DIR / "static" / "catalog" / "products"


def home(request):
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT name, category, subcategory, production, materials, price_in_rubles, image
            FROM products
            ORDER BY id
        """)
        rows = cursor.fetchall()
        cursor.execute("""
            SELECT name, SUM(available_quantity)
            FROM "Stock_items"
            GROUP BY name
        """)
        stock = dict(cursor.fetchall())

    products = []
    for name, category, subcategory, production, materials, price, image in rows:
        filename = Path(image or "").name
        image_path = "catalog/picture.png"
        if filename and (PRODUCT_IMAGES / filename).is_file():
            image_path = f"catalog/products/{filename}"
        quantity = stock.get(name, 0)
        products.append((name, category, subcategory, production, materials, price, image_path, quantity))

    return render(request, "index.html", {"products": products, "static_url": settings.STATIC_URL})
