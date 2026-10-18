import os

from decouple import Csv, config

# base.py requires SECRET_KEY, so supply the dev-only default before importing it.
# config() reads os.environ first, then .env, so a real value is never overridden.
os.environ["SECRET_KEY"] = config(
    "SECRET_KEY", default="django-insecure-dev-only-key-do-not-use-in-production"
)

from .base import *  # noqa: E402,F401,F403

DEBUG = config("DEBUG", default=True, cast=bool)

ALLOWED_HOSTS = config("ALLOWED_HOSTS", default="localhost,127.0.0.1", cast=Csv())

DEV_FRONTEND_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"

CORS_ALLOWED_ORIGINS = load_origins(  # noqa: F405
    "CORS_ALLOWED_ORIGINS", default=DEV_FRONTEND_ORIGINS
)
CSRF_TRUSTED_ORIGINS = load_origins(  # noqa: F405
    "CSRF_TRUSTED_ORIGINS", default=DEV_FRONTEND_ORIGINS
)
