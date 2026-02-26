"""
Flask microservice used to expose a minimal REST API
for retrieving file replicas from Rucio.

This service acts as a bridge between:
- The frontend / backend application
- The Rucio data management system

It exposes:
    GET /api/files?name=<did_name>

and returns the list of physical file names (PFNs)
associated with the requested DID.
"""

# ---------------------------------------------------
# Imports
# ---------------------------------------------------

# Flask framework (HTTP server + routing)
from flask import Flask, request, jsonify

# Rucio Python client (data management system client)
from rucio.client import Client


# ---------------------------------------------------
# Application Initialization
# ---------------------------------------------------

# Create the Flask application instance
app = Flask(__name__)

# Instantiate the Rucio client
# This assumes that Rucio authentication/configuration
# is correctly set in the environment (e.g. rucio.cfg)
client = Client()


# ---------------------------------------------------
# API Endpoint
# ---------------------------------------------------

@app.route('/api/files', methods=['GET'])
def get_files():
    """
    Retrieve file replicas from Rucio for a given DID name.

    Query Parameters:
        name (str): The DID name to search for.

    Returns:
        JSON list of PFNs (Physical File Names)
        OR error message with HTTP 500 status code.
    """

    try:
        # Extract the DID name from query parameters
        name = request.args.get('name')

        # Call Rucio to list replicas for the given DID
        # Parameters:
        #   - scope: Rucio namespace (here fixed to "spoke3")
        #   - name: DID name provided by the user
        #   - ignore_availability: include only available replicas
        #   - rse_expression: restrict search to a specific RSE
        files = client.list_replicas(
            dids=[{"scope": "spoke3", "name": name}],
            ignore_availability=False,
            rse_expression="rse=ICSC_USERDISK"
        )

        # Collect Physical File Names (PFNs)
        results = []

        # The Rucio response is an iterable of dictionaries.
        # Each dictionary contains replica information,
        # including the "pfns" mapping.
        for f in files:
            for k in f['pfns'].keys():
                results.append(k)

        # Return results as JSON list
        return jsonify(results)

    except Exception as e:
        # In case of error, return JSON error message
        # with HTTP 500 (Internal Server Error)
        return jsonify({"error": str(e)}), 500


# ---------------------------------------------------
# Development Entry Point
# ---------------------------------------------------

if __name__ == '__main__':
    """
    If this file is executed directly:
        - Start the Flask development server
        - Enable debug mode

    Debug mode:
        - Auto-reload on changes
        - Detailed error tracebacks

    NOTE:
    Debug mode should NOT be enabled in production.
    """
    app.run(debug=True)
