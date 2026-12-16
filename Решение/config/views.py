from django.http import JsonResponse

from .db import query


def products(request):
    return JsonResponse(query("SELECT * FROM products ORDER BY id"), safe=False)


def stock(request):
    return JsonResponse(query('SELECT * FROM "Stock_items" WHERE available_quantity > 0'), safe=False)
