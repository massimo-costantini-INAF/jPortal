#!/bin/bash
#
# jAll.sh
#
# Executes all main jPortal services sequentially.
#
# This script:
#   1. Starts the Spring Boot application (jPortal.sh)
#   2. Starts the Rucio microservice (jRucio.sh)
#   3. Starts the TAP service (jTAP.sh)
#
# Each script is expected to be executable and located
# in the same directory as this file.
#

./jPortal.sh
./jRucio.sh
./jTAP.sh
