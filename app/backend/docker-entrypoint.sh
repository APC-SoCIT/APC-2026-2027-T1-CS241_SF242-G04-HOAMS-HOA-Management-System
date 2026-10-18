#!/bin/sh
set -e

python manage.py migrate --noinput
python manage.py createcachetable
python manage.py ensure_admin

exec gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 3 --timeout 120 config.wsgi:application