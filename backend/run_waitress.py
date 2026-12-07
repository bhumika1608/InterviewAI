from django.contrib.staticfiles.handlers import StaticFilesHandler
from waitress import serve

from config.wsgi import application


serve(StaticFilesHandler(application), host='127.0.0.1', port=8000)
