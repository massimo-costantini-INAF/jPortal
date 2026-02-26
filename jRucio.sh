#!/bin/bash
#
# jRucio.sh
#
# Starts the Rucio microservice using Gunicorn.
#
# Workflow:
#   1. Navigates to the Rucio backend directory.
#   2. Launches the Flask application via Gunicorn.
#   3. Runs the service in background.
#   4. Returns to the main project directory.
#

# Navigate to the Rucio backend directory
cd /opt/jPortal/backend/rucio

# Start the Flask application using Gunicorn
# -w 4        : number of worker processes
# -b localhost:5000 : bind to localhost on port 5000
# app:app     : module and Flask application instance
gunicorn -w 4 -b localhost:5000 app:app &

# Return to the main project directory
cd /opt/jPortal
