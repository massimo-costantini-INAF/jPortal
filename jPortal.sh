#!/bin/bash
#
# jPortal.sh
#
# Builds and starts the main jPortal Spring Boot application.
#
# Workflow:
#   1. Builds the frontend (Vue) production bundle.
#   2. Packages the backend (Spring Boot) including the GUI assets.
#   3. Starts the generated JAR file in background.
#

# Navigate to the frontend directory
cd /opt/jPortal/frontend

# Build the production frontend bundle
npm run build

# Navigate to the backend directory
cd ../backend

# Clean and package the Spring Boot application
# -DskipTests skips test execution
# -Pinclude-gui activates the profile that embeds the frontend build
mvn clean package -DskipTests -Pinclude-gui

# Start the packaged Spring Boot application in background
java -jar target/jPortal.jar &

# Return to the main project directory
cd /opt/jPortal
