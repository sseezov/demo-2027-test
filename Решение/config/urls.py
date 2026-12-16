from django.conf import settings
from django.http import FileResponse
from django.urls import path

from . import views


def home(request):
    return FileResponse(open(settings.BASE_DIR / "templates/index.html", "rb"))


urlpatterns = [
    path("", home, name="home"),
    path("api/stock/", views.stock),
    path("api/products/", views.products),
]
