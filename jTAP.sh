#!/bin/bash
#
# jTAP.sh
#
# Starts the TAP (Table Access Protocol) Node.js service.
#
# Workflow:
#   1. Navigates to the TAP backend directory.
#   2. Starts the Node.js application using the configured npm script.
#   3. Runs the service in background.
#   4. Returns to the main project directory.
#

# Navigate to the TAP backend directory
cd /opt/jPortal/backend/tap

# Start the TAP service using the npm start script
npm start &

# Return to the main project directory
cd /opt/jPortal
