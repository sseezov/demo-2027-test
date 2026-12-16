"""Запустить Django на свободном порту для браузерных тестов."""
import os
import sys
from pathlib import Path
from wsgiref.simple_server import make_server

from django.contrib.staticfiles.handlers import StaticFilesHandler
from django.core.wsgi import get_wsgi_application

sys.path.insert(0, str(Path.cwd()))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
app = StaticFilesHandler(get_wsgi_application())
with make_server("127.0.0.1", 0, app) as server:
    print(f"http://127.0.0.1:{server.server_port}", flush=True)
    server.serve_forever()
