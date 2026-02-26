#!/bin/bash
#
# jInstall.sh
#
# Installs all required dependencies for the jPortal system.
#
# Workflow:
#   1. Installs frontend (Vue) dependencies and builds assets.
#   2. Installs TAP (Node.js) backend dependencies.
#   3. Installs Gunicorn for the Rucio Flask service.
#

# Navigate to the frontend directory
cd /opt/jPortal/frontend

# Install frontend dependencies
npm install

# Install additional frontend libraries
npm install axios
npm install vue-unicons --save
npm install vue2-editor --save

# Build frontend production assets
npx vue-cli-service build

# Update browserslist database
npx update-browserslist-db@latest


# Navigate to the TAP backend directory
cd /opt/jPortal/backend/tap

# Install base Node.js dependencies
npm install

# Install required backend libraries
npm install redis
npm install axios
npm install express body-parser pg
npm install fast-xml-parser
npm install cors
npm install uuid
npm install xmlbuilder
npm install xml2js
npm install raw-body


# Navigate to the Rucio backend directory
cd /opt/jPortal/backend/rucio

# Install Gunicorn (WSGI server for Flask)
# pip install gunicorn
sudo apt install gunicorn


# Return to the main project directory
cd /opt/jPortal
