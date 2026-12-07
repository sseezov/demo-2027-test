from django.urls import path
from django.views.generic import TemplateView

urlpatterns = [
    path("", TemplateView.as_view(
        template_name="index.html",
        extra_context={"title": "Демоэкзамен 2027"},
    ), name="home"),
]
