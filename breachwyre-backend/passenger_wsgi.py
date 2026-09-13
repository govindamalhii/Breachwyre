import sys
import os

# Ensure the app directory is in the system path
sys.path.insert(0, os.path.dirname(__file__))

from main import app
from a2wsgi import ASGIMiddleware

# Phusion Passenger on Hostinger expects a WSGI callable named "application"
# We wrap the FastAPI ASGI app into a WSGI app so Hostinger can run it!
application = ASGIMiddleware(app)
