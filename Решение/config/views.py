from django.conf import settings
from django.db import connection
from django.shortcuts import render

def home(request):
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT name, category, subcategory, production, materials, price_in_rubles
            FROM products
            ORDER BY id
        """)
        products = cursor.fetchall()

    return render(request, "index.html", {"products": products, "static_url": settings.STATIC_URL})
