/**
 * TAP Backend Server
 * ------------------
 * Node.js Express server implementing TAP, Datalink, GaiaMerger proxy,
 * query execution, logging, and Redis-based temporary storage.
 *
 * This service exposes:
 *  - TAP endpoints (/tap, /availability, /capabilities, /tables, /sync)
 *  - Custom SQL execution endpoint (/executeQuery)
 *  - Download logging endpoint (/logDownload)
 *  - Datalink and GaiaMerger integration endpoints
 *
 * Technologies:
 *  - Express
 *  - PostgreSQL (pg)
 *  - Redis
 *  - xmlbuilder
 *  - Axios
 */

const axios = require('axios');
const express = require('express');
const bodyParser = require('body-parser');
const { Client } = require('pg');
const xmlbuilder = require('xmlbuilder');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const https = require('https');

const { createClient } = require('redis');

const redisClient = createClient(); // default: localhost:6379
redisClient.connect()
	.then(() => console.log(" Redis connected successfully"))
	.catch(err => console.error(" Redis connection error:", err));

const DEFAULT_TTL = 3600;

async function cacheResultForClient(clientId, uuid, data, ttl = DEFAULT_TTL) {
	const key = `client:${clientId}:query:${uuid}`;
	await redisClient.set(key, JSON.stringify(data), { EX: ttl });
}

async function getResultForClient(clientId, uuid) {
	const key = `client:${clientId}:query:${uuid}`;
	const val = await redisClient.get(key);
	return val ? JSON.parse(val) : null;
}

const httpsAgent = new https.Agent({
	rejectUnauthorized: false
});

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());




// TAP_schema configuration
const client = new Client({
	user: 'postgres',
	host: '131.154.99.93',
	database: 'spoke3',
	password: '******',
	port: 5432,
});
client.connect()
	.then(() => console.log(' Successfully connected to spoke3 database'))
	.catch(err => console.error(' Database connection error:', err));

// Endpoint /tap
app.get("/tap", (req, res) => {
	res.send(`
	<!DOCTYPE html>
	<html lang="en">
	<head>
	    <meta charset="UTF-8">
	    <meta name="viewport" content="width=device-width, initial-scale=1.0">
	    <title>IA2 jTAP Service</title>
	    <style>
		body { font-family: Arial, sans-serif; margin: 40px; padding: 20px; background-color: #f4f4f4; }
		h1 { color: #333; }
		ul { list-style-type: none; padding: 0; }
		li { margin: 10px 0; }
		a { text-decoration: none; color: #007bff; font-weight: bold; }
		a:hover { text-decoration: underline; }
	    </style>
	</head>
	<body>
	    <h1>Welcome to the IA2 jTAP Service</h1>
	    <p>This service provides access to astronomical data using the Table Access Protocol (TAP).</p>
	    <h2>Available resources:</h2>
	    <ul>
		<li><a href="/tap/availability">availability</a> - Service availability</li>
		<li><a href="/tap/capabilities">capabilities</a> - Service capabilities</li>
		<li><a href="/tap/tables">tables</a> - Available tables</li>
		<li><a href="/tap/sync">sync</a> - Synchronous queries</li>
		<li><a href="/tap/async">async</a> - Asynchronous queries</li>
	    </ul>
	</body>
	</html>
    `);
});

// Endpoint /availability
app.get('/tap/availability', (req, res) => {
	let availability = xmlbuilder.create('availability', {
		encoding: 'UTF-8'
	})
		.att('xmlns', 'http://www.ivoa.net/xml/VOSIAvailability/v1.0')
		.att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
		.att('xsi:schemaLocation', 'http://www.ivoa.net/xml/VOSIAvailability/v1.0 http://www.ivoa.net/xml/VOSIAvailability/v1.0');

	availability.ele('available', 'true');
	availability.ele('note', 'TAP service available.');

	const xmlString = availability.end({ pretty: true });

	res.setHeader('Content-Type', 'application/xml');
	res.send(xmlString);
});

// Endpoint /capabilities
app.get('/tap/capabilities', (req, res) => {
	const baseURL = "https://131.154.98.26.myip.cloud.infn.it/tap"; // Replace with the actual base URL

	let capabilities = xmlbuilder.create('vosi:capabilities', {
		encoding: 'UTF-8'
	})
		.att('xmlns:vosi', 'http://www.ivoa.net/xml/VOSICapabilities/v1.0')
		.att('xmlns:tr', 'http://www.ivoa.net/xml/TAPRegExt/v1.0')
		.att('xmlns:vs', 'http://www.ivoa.net/xml/VODataService/v1.0')
		.att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
		.att('xsi:schemaLocation', 
			'http://www.ivoa.net/xml/VOSICapabilities/v1.0 http://www.ivoa.net/xml/VOSICapabilities/v1.0 ' +
			'http://www.ivoa.net/xml/TAPRegExt/v1.0 http://www.ivoa.net/xml/TAPRegExt/v1.0 ' +
			'http://www.ivoa.net/xml/VOResource/v1.0 http://www.ivoa.net/xml/VOResource/v1.0 ' +
			'http://www.ivoa.net/xml/VODataService/v1.0 http://www.ivoa.net/xml/VODataService/v1.0');

	// Capability TAP
	let tapCapability = capabilities.ele('capability', { standardID: 'ivo://ivoa.net/std/TAP', 'xsi:type': 'tr:TableAccess' });
	let interface = tapCapability.ele('interface', { role: 'std', 'xsi:type': 'vs:ParamHTTP' });
	interface.ele('accessURL', { use: 'base' }, baseURL);

	let language = tapCapability.ele('language');
	language.ele('name', 'ADQL');
	language.ele('version', { 'ivo-id': 'ivo://ivoa.net/std/ADQL#v2.0' }, '2.0');
	language.ele('description', 'ADQL 2.0');

	const formats = [
		{ mime: "application/x-votable+xml", alias: "votable" },
		{ mime: "application/x-votable+xml;serialization=BINARY2", alias: "votable/b2" },
		{ mime: "application/x-votable+xml;serialization=TABLEDATA", alias: "votable/td" },
		{ mime: "application/x-votable+xml;serialization=FITS", alias: "votable/fits" },
		{ mime: "application/fits", alias: "fits" },
		{ mime: "application/json", alias: "json" },
		{ mime: "text/csv", alias: "csv" },
		{ mime: "text/tab-separated-values", alias: "tsv" },
		{ mime: "text/plain", alias: "text" },
		{ mime: "text/html", alias: "html" }
	];

	formats.forEach(format => {
		let outputFormat = tapCapability.ele('outputFormat');
		outputFormat.ele('mime', format.mime);
		outputFormat.ele('alias', format.alias);
	});

	tapCapability.ele('retentionPeriod').ele('default', '0').up().ele('hard', '0');
	tapCapability.ele('executionDuration').ele('default', '0').up().ele('hard', '0');

	// Capability tables
	let tablesCapability = capabilities.ele('capability', { standardID: 'ivo://ivoa.net/std/VOSI#tables' });
	let tablesInterface = tablesCapability.ele('interface', { 'xsi:type': 'vs:ParamHTTP', role: 'std' });
	tablesInterface.ele('accessURL', { use: 'full' }, `${baseURL}/tables`);

	// Capability capabilities
	let capabilitiesCapability = capabilities.ele('capability', { standardID: 'ivo://ivoa.net/std/VOSI#capabilities' });
	let capabilitiesInterface = capabilitiesCapability.ele('interface', { 'xsi:type': 'vs:ParamHTTP', role: 'std' });
	capabilitiesInterface.ele('accessURL', { use: 'full' }, `${baseURL}/capabilities`);

	// Capability availability
	let availabilityCapability = capabilities.ele('capability', { standardID: 'ivo://ivoa.net/std/VOSI#availability' });
	let availabilityInterface = availabilityCapability.ele('interface', { 'xsi:type': 'vs:ParamHTTP', role: 'std' });
	availabilityInterface.ele('accessURL', { use: 'full' }, `${baseURL}/availability`);

	const xmlString = capabilities.end({ pretty: true });

	res.setHeader('Content-Type', 'application/xml');
	res.send(xmlString);
});

// Endpoint /tables
app.get('/tap/tables', async (req, res) => {
	try {
		const result = await client.query(`
    SELECT
    t.schema_name,
    t.table_name,
    t.table_type,
    COALESCE(c.column_name, 'undefined') AS column_name,
    COALESCE(c.datatype, 'UNKNOWN') AS datatype,
    COALESCE(c.description, '') AS description
FROM tap_schema.tables t
LEFT JOIN tap_schema.columns c
ON t.table_name = c.table_name
ORDER BY t.schema_name, t.table_name, c.column_index; -- Using column_index instead of ordinal_position
    `);

		let tablesXML = xmlbuilder.create('vosi:tableset', {
			version: '1.0',
			encoding: 'UTF-8'
		})
			.att('xmlns:vosi', 'http://www.ivoa.net/xml/VOSITables/v1.0')
			.att('xmlns:vod', 'http://www.ivoa.net/xml/VODataService/v1.1')
			.att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
			.att('xsi:schemaLocation', 'http://www.ivoa.net/xml/VODataService/v1.1 http://www.ivoa.net/xml/VODataService/v1.1 http://www.ivoa.net/xml/VOSITables/v1.0 http://vo.ari.uni-heidelberg.de/docs/schemata/VOSITables-v1.0.xsd');

		const schemas = {};

		result.rows.forEach(row => {
			const schemaName = row.schema_name || "unknown";
			const tableName = row.table_name || "unnamed_table";
			const columnName = row.column_name || "unnamed_column";
			const datatype = row.datatype || "UNKNOWN";
			const description = row.description || "";

			if (!schemas[schemaName]) {
				schemas[schemaName] = {};
			}

			if (!schemas[schemaName][tableName]) {
				schemas[schemaName][tableName] = {
					description: description,
					columns: []
				};
			}

			schemas[schemaName][tableName].columns.push({
				name: columnName,
				dataType: datatype,
				description: description
			});
		});

		for (const schema in schemas) {
			let schemaXML = tablesXML.ele('schema');
			schemaXML.ele('name', schema);

			for (const table in schemas[schema]) {
				let tableXML = schemaXML.ele('table');
				tableXML.ele('name', table);
				tableXML.ele('description', schemas[schema][table].description || "");

				schemas[schema][table].columns.forEach(column => {
					let columnXML = tableXML.ele('column');
					columnXML.ele('name', column.name);
					columnXML.ele('description', column.description || "");
					columnXML.ele('dataType', { 'xsi:type': 'vod:TAPType' }, column.dataType);
				});
			}
		}

		res.setHeader('Content-Type', 'application/xml; charset=UTF-8');
		res.send(tablesXML.end({ pretty: true }));
	} catch (error) {
		console.error("Error in /tap/tables:", error.message);
		res.status(500).send(`<?xml version="1.0" encoding="UTF-8"?><error>${error.message}</error>`);
	}
});

// Endpoint /sync
const { v4: uuidv4 } = require('uuid');

app.all('/tap/sync', async (req, res) => {
	const query = req.method === 'GET' ? req.query.QUERY : req.body.QUERY;
	let requestType = req.method === 'GET' ? req.query.request : req.body.request;

	if (!requestType) requestType = 'doQuery';

	if (requestType !== 'doQuery' && requestType !== 'getCapabilities') {
		let errorResponse = xmlbuilder.create('VOTABLE', { encoding: 'UTF-8' })
			.att('version', '1.3')
			.att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
			.att('xsi:schemaLocation', 'http://www.ivoa.net/xml/VOTable/v1.3 http://www.ivoa.net/xml/VOTable/v1.3')
			.ele('RESOURCE', { type: 'results' })
			.ele('INFO', { name: 'QUERY_STATUS', value: 'ERROR' }, 'The parameter "request" must be "doQuery" or "getCapabilities"!')
			.up().end({ pretty: true });

		res.setHeader('Content-Type', 'application/xml');
		return res.status(400).send(errorResponse);
	}

	if (!query) {
		let errorResponse = xmlbuilder.create('VOTABLE', { encoding: 'UTF-8' })
			.att('version', '1.3')
			.att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
			.att('xsi:schemaLocation', 'http://www.ivoa.net/xml/VOTable/v1.3 http://www.ivoa.net/xml/VOTable/v1.3')
			.ele('RESOURCE', { type: 'results' })
			.ele('INFO', { name: 'QUERY_STATUS', value: 'ERROR' }, 'Missing QUERY parameter.')
			.up().end({ pretty: true });

		res.setHeader('Content-Type', 'application/xml');
		return res.status(400).send(errorResponse);
	}

	try {
		const result = await client.query(query);
		const clientId = req.query.clientId || req.body.clientId || uuidv4();

		for (const row of result.rows) {
			const row_uuid = uuidv4();
			row.row_uuid = row_uuid;
			row.access_url = `https://131.154.98.26.myip.cloud.infn.it/datalink?id=${row_uuid}&clientId=${clientId}`;
			await cacheResultForClient(clientId, row_uuid, row);
		}

		const votable = xmlbuilder.create('VOTABLE', { encoding: 'UTF-8' })
			.att('version', '1.3')
			.att('xmlns', 'http://www.ivoa.net/xml/VOTable/v1.3');

		const resource = votable.ele('RESOURCE', { type: 'results' });
		const table = resource.ele('TABLE');

		const desiredColumns = [
			'file_name',
			'source_id',
			'alpha',
			'alpha_star_error',
			'delta',
			'delta_error',
			'mu_alpha_star',
			'mu_alpha_star_error',
			'mu_delta',
			'mu_delta_error',
			'nu_eff_used_in_astrometry',
			'radial_velocity',
			'radial_velocity_error',
			'varpi',
			'varpi_error'
		];

		const filteredFields = desiredColumns
			.map(name => result.fields.find(f => f.name === name))
			.filter(Boolean);

		filteredFields.forEach(field => {
			const datatype = mapPostgresType(field.dataTypeID, field);
			let fieldXML = table.ele('FIELD', { name: field.name, datatype: datatype });
			if (datatype.startsWith("char(") || datatype === "char(*)") {
				fieldXML.att('arraysize', "*");
			}
		});

		table.ele('FIELD', { name: 'access_url', datatype: 'char', arraysize: '*' });

		const data = table.ele('DATA').ele('TABLEDATA');

		result.rows.forEach(row => {
			const tr = data.ele('TR');
			filteredFields.forEach(field => {
				const fieldType = mapPostgresType(field.dataTypeID, field);
				let value = row[field.name];

				if (value === null || value === undefined) {
					tr.ele('TD', '');
				} else if (typeof value === "number") {
					const isInt = Number.isInteger(value);
					tr.ele('TD', isInt ? value.toString() : value.toString().replace(/\.0+$/, ''));
				} else if (value instanceof Date) {
					tr.ele('TD', value.toISOString().replace("T", " ").replace("Z", ""));
				} else {
					tr.ele('TD', value.toString());
				}
			});

			tr.ele('TD', row.access_url);
		});

		res.setHeader('Content-Type', 'application/xml');
		res.send(votable.end({ pretty: true }));
	} catch (error) {
		console.error(" Error in /tap/sync:", error.message);
		const errorResponse = xmlbuilder.create('VOTABLE', { encoding: 'UTF-8' })
			.att('version', '1.3')
			.att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
			.att('xsi:schemaLocation', 'http://www.ivoa.net/xml/VOTable/v1.3 http://www.ivoa.net/xml/VOTable/v1.3')
			.ele('RESOURCE', { type: 'results' })
			.ele('INFO', { name: 'QUERY_STATUS', value: 'ERROR' }, error.message)
			.up().end({ pretty: true });

		res.setHeader('Content-Type', 'application/xml');
		res.status(500).send(errorResponse);
	}
});

function mapPostgresType(typeID, field) {
	const typeMap = {
		16: "boolean",    // Boolean
		20: "long",       // BIGINT
		21: "short",      // SMALLINT
		23: "int",        // INTEGER
		25: "char(*)",    // TEXT
		700: "float",     // REAL
		701: "double",    // DOUBLE PRECISION
		1043: "char(*)",  // VARCHAR
		1082: "char(10)", // DATE → correct format (YYYY-MM-DD)
		1114: "char(26)", // TIMESTAMP without time zone → correct format with microseconds (YYYY-MM-DD HH:MM:SS.ffffff)
		1184: "char(26)", // TIMESTAMP WITH TIME ZONE → same format
	};

	if (typeID === 1700) {
		return "float"; 
	}

	return typeMap[typeID] || "char(*)";
}



/**
 * Endpoint used to execute an SQL query on the spoke3 database.
 */
app.post('/executeQuery', async (req, res) => {
	const sqlQuery = req.body.query;
	const user = req.body.user || 'anonymous';
	const timestamp = new Date().toLocaleString('en-GB', { timeZone: 'Europe/Rome' });

	if (!sqlQuery) {
		return res.status(400).json({ error: 'Query not provided' });
	}

	const logMessage = `${timestamp} - User: ${user} - Query: ${sqlQuery}\n`;
	fs.appendFile(path.join(__dirname, 'query_logs.txt'), logMessage, (err) => {
		if (err) {
			console.error(' Error writing query log:', err);
		}
	});

	try {
		const result = await client.query(sqlQuery);
		res.json(result.rows);
	} catch (error) {
		res.status(500).json({ error: error.message });
	}
});

/**
 * Endpoint used to log user download actions.
 */
app.post('/logDownload', (req, res) => {
	const { user, link } = req.body;
	const timestamp = new Date().toLocaleString('en-GB', { timeZone: 'Europe/Rome' });

	if (!link) {
		return res.status(400).json({ error: 'Link not provided' });
	}

	const logMessage = `${timestamp} - User: ${user} - Clicked Link: ${link}\n`;
	fs.appendFile(path.join(__dirname, 'query_logs.txt'), logMessage, (err) => {
		if (err) {
			console.error(' Error writing query log di download:', err);
			return res.status(500).json({ error: 'Unable to log the download' });
		}
		res.json({ success: true });
	});
});

/**
 * Datalink endpoint
 */

// Endpoint /datalink to provide data in VOTable format
app.get('/datalink', async (req, res) => {
	const { id, clientId } = req.query;

	if (!id || !clientId) {
		return res.status(400).send('Missing id or clientId');
	}

	const rowData = await getResultForClient(clientId, id);
	if (!rowData) {
		return res.status(404).send('Row not found or expired.');
	}

	//  Determina se  una riga "source" o "transit"
	const type = rowData.transit_id ? 'transits' : 'sources';

	const uuid = require('uuid').v4();
	const storeKey = `client:${clientId}:merge:${type}:${uuid}`;
	await redisClient.set(storeKey, JSON.stringify(rowData), { EX: DEFAULT_TTL });
	console.log(`\n Row ${uuid} saved in Redis under ${storeKey}`);

	// Prepara URLs
	const didName = rowData.did_name;
	const keyName = rowData.key_name;
	const sourceId = rowData.source_id;
	const transitsUrl = `https://131.154.98.26.myip.cloud.infn.it/datalink/transits?id=${id}&clientId=${clientId}`;
	const gaiamergerUrl = `https://131.154.98.26.myip.cloud.infn.it/datalink/gaiamerger?id=${uuid}&clientId=${clientId}`;

	try {
		const progenitorUrl = (await axios.get(
			`https://131.154.98.26.myip.cloud.infn.it/api/files?name=${encodeURIComponent(didName)}`,
			{ httpsAgent }
		)).data[0];

		// Build the VOTable with the standard rows
		const votable = xmlbuilder.create('VOTABLE', { encoding: 'UTF-8' })
			.att('version', '1.3')
			.att('xmlns', 'http://www.ivoa.net/xml/VOTable/v1.3');

		const resource = votable.ele('RESOURCE', { type: 'results' });
		const table = resource.ele('TABLE');

		table.ele('FIELD', { name: 'access_url', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'description', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'content_type', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'semantics', datatype: 'char', arraysize: '*' });

		const data = table.ele('DATA').ele('TABLEDATA');

		data.ele('TR')
			.ele('TD', gaiamergerUrl).up()
			.ele('TD', 'Cut & Merge (extracted from the progenitor dataset)').up()
			.ele('TD', 'application/x-hdf5').up()
			.ele('TD', '#this');

		data.ele('TR')
			.ele('TD', progenitorUrl).up()
			.ele('TD', 'Original progenitor dataset').up()
			.ele('TD', 'application/x-hdf5').up()
			.ele('TD', '#progenitor');

		if (type === 'sources') {
			data.ele('TR')
				.ele('TD', transitsUrl).up()
				.ele('TD', 'Link to Astroelementary entries').up()
				.ele('TD', 'application/x-votable+xml').up()
				.ele('TD', '#counterpart');
		}

		res.setHeader('Content-Type', 'application/xml');
		res.send(votable.end({ pretty: true }));

	} catch (error) {
		console.error(" Error in datalink:", error.response?.data || error.message);
		res.status(500).send('Error retrieving URLs');
	}
});

app.get('/datalink/progenitor', async (req, res) => {

	const { id, clientId } = req.query;

	if (!id) {
		return res.status(404).send('Missing id');
	}

	const rowData = await getResultForClient(clientId, id);

	if (!rowData) {
		return res.status(404).send("Row not found or expired.");
	}


	const didName = rowData.did_name;

	try {
		const rucioResponse = await axios.get(
			`https://131.154.98.26.myip.cloud.infn.it/api/files?name=${encodeURIComponent(didName)}`,
			{ httpsAgent }
		);

		const fileUrl = rucioResponse.data[0];

		const votable = xmlbuilder.create('VOTABLE', { encoding: 'UTF-8' })
			.att('version', '1.3')
			.att('xmlns', 'http://www.ivoa.net/xml/VOTable/v1.3');

		const resource = votable.ele('RESOURCE', { type: 'results' });
		const table = resource.ele('TABLE');

		table.ele('FIELD', { name: 'access_url', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'description', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'content_type', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'semantics', datatype: 'char', arraysize: '*' });

		const data = table.ele('DATA').ele('TABLEDATA');
		const tr = data.ele('TR');
		tr.ele('TD', fileUrl);
		tr.ele('TD', 'Original progenitor dataset');
		tr.ele('TD', 'application/x-hdf5');
		tr.ele('TD', '#progenitor');

		res.setHeader('Content-Type', 'application/xml');
		res.send(votable.end({ pretty: true }));
	} catch (error) {
		console.error(" Error calling Rucio API:", error.response?.data || error.message);
		res.status(500).send('Error retrieving progenitor file URL');
	}
});

app.get('/datalink/transits', async (req, res) => {
	const { id, clientId } = req.query;


	if (!id || !clientId) {
		return res.status(400).send("Missing id or clientId");
	}

	const rowData = await getResultForClient(clientId, id);

	if (!rowData) {
		return res.status(404).send("Row not found or expired.");
	}

	const sourceId = rowData.source_id;

	const transitsQuery = `
    SELECT 
      a.file_name, 
      c.source_id, 
      a.transit_id, 
      a.ac_win_coord, 
      to_char(a.transit_time AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') as transit_time,
      c.did_name,
      c.key_name
    FROM gaia.astroelementary a
    JOIN gaia.crossmatch c ON a.transit_id = c.transit_id
    WHERE c.source_id = $1;
  `;

	try {
		const result = await client.query(transitsQuery, [sourceId]);

		if (result.rows.length === 0) {
			return res.status(404).send(`No transit found for source_id ${sourceId}`);
		}

		const votable = xmlbuilder.create('VOTABLE', { encoding: 'UTF-8' })
			.att('version', '1.3')
			.att('xmlns', 'http://www.ivoa.net/xml/VOTable/v1.3');

		const resource = votable.ele('RESOURCE', { type: 'results' });
		const table = resource.ele('TABLE');

		table.ele('FIELD', { name: 'file_name', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'source_id', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'transit_id', datatype: 'long' });
		table.ele('FIELD', { name: 'ac_win_coord', datatype: 'char', arraysize: '*' });  // char, non double
		table.ele('FIELD', { name: 'transit_time', datatype: 'char', arraysize: '*' });
		table.ele('FIELD', { name: 'access_url', datatype: 'char', arraysize: '*' });

		const data = table.ele('DATA').ele('TABLEDATA');

		for (const row of result.rows) {
			const row_uuid = uuidv4();

			await cacheResultForClient(clientId, row_uuid, {
				did_name: row.did_name,
				source_id: row.source_id,
				transit_id: row.transit_id,
				key_name: row.key_name,
			});

			const generatedUrl = `https://131.154.98.26.myip.cloud.infn.it/datalink?id=${row_uuid}&clientId=${clientId}`;

			const tr = data.ele('TR');
			tr.ele('TD', row.file_name);
			tr.ele('TD', row.source_id);
			tr.ele('TD', row.transit_id.toString());

			// Format ac_win_coord senza ".0" e come stringa
			const coord = Array.isArray(row.ac_win_coord)
				? row.ac_win_coord.map(n => parseInt(n)).join(", ")
				: row.ac_win_coord.toString();

			tr.ele('TD', coord);
			tr.ele('TD', row.transit_time);
			tr.ele('TD', generatedUrl);
		}

		res.setHeader('Content-Type', 'application/xml');
		res.send(votable.end({ pretty: true }));
	} catch (error) {
		console.error(" Error retrieving transits:", error.message);
		res.status(500).send(`Error retrieving transits: ${error.message}`);
	}
});

// Helper function: normalize row fields
function normalizeRow(row) {
	return {
		didName: row.did_name,
		sourceId: row.source_id,
		keyName: row.key_name,
		...(row.transit_id && { transitId: row.transit_id })
	};
}

// Helper function: retrieve row and type from Redis (merge store)
async function getMergeRow(clientId, id) {
	for (const type of ['sources', 'transits']) {
		const key = `client:${clientId}:merge:${type}:${id}`;
		const val = await redisClient.get(key);
		if (val) return { data: JSON.parse(val), type };
	}
	return null;
}

// Generalized endpoint for GaiaMerger (uses Redis merge store)
app.get('/datalink/gaiamerger', async (req, res) => {
	const { id, clientId } = req.query;

	if (!id || !clientId) {
		return res.status(400).send('Missing id or clientId');
	}

	const result = await getMergeRow(clientId, id);
	if (!result) {
		return res.status(404).send("Row not found or expired.");
	}

	const { type } = result;

	const keys = await redisClient.keys(`client:${clientId}:merge:${type}:*`);
	const values = await Promise.all(keys.map(k => redisClient.get(k)));
	const dataArray = values.map(val => normalizeRow(JSON.parse(val)));

	// If type is "transits", also include the corresponding sources
	let payload;

	if (type === 'transits') {
		const sourceKeys = await redisClient.keys(`client:${clientId}:merge:sources:*`);
		const sourceVals = await Promise.all(sourceKeys.map(k => redisClient.get(k)));
		const sourceData = sourceVals.map(val => JSON.parse(val));

		payload = {
			type: 'both',
			data: [...dataArray, ...sourceData.map(normalizeRow)]
		};
	} else {
		payload = {
			type: 'sources',
			data: dataArray
		};
	}

	console.log("Data sent to GaiaMerger:", JSON.stringify(payload, null, 2));

	try {
		const mergerResponse = await axios.post(
			'https://131.154.98.26.myip.cloud.infn.it/gaiaMerger',
			payload,
			{ httpsAgent }
		);

		const fileName = mergerResponse.data;

		const rucioResponse = await axios.get(
			`https://131.154.98.26.myip.cloud.infn.it/api/files?name=${encodeURIComponent(fileName)}`,
			{ httpsAgent }
		);

		const fileUrl = rucioResponse.data[0];

		// Redirect directly to the file for immediate download
		return res.redirect(fileUrl);

	} catch (error) {
		console.error(" Error calling GaiaMerger service:", error.response?.data || error.message);
		return res.status(500).send('Error executing GaiaMerger');
	}
});

/**
*/
const PORT = 3000;
app.listen(PORT, () => {
	console.log(` Server running at http://localhost:${PORT}`);
});

