<template>
	<!--
		FermiView Template

		- Provides an ADQL editor and parameter form for querying Fermi datasets.
		- Supports database selection (Photon / Spacecraft).
		- Displays merged results (database rows + resolved file URLs).
		- Shows execution messages and timing metrics in a console panel.
	-->
	<div>

		<div class="d-flex justify-content-start align-items-center">
			<b-button @click="handleADQL()" variant="light" class="mr-2">Edit</b-button>
			<b-button :disabled="!isSearchEnabled" @click="handleSearch()" variant="light" class="mr-2">Search</b-button>
			<b-button :disabled="!isFermiToolsEnabled" @click="handleFTools()" variant="light" class="mr-2">-> Fermitools</b-button>
			<b-button @click="handleReset()" variant="light" class="mr-2">Reset</b-button>
		</div>

		<div v-if="showDropDown">

			<div class="d-flex justify-content-start align-items-center mt-2">
				<b-dropdown id="dropdown1" class="mr-2" style="margin-bottom: 20px;" :text="selectedDB" variant="light">
					<b-dropdown-item @click="handleDB('Photon')">Photon</b-dropdown-item>
					<b-dropdown-item @click="handleDB('Spacecraft')">Spacecraft</b-dropdown-item>
				</b-dropdown>
			</div>

		</div>

		<div v-if="showADQLQuery" class="mt-3">

			<div class="table-with-label">
				<div class="table-label">Editor</div>
				<div class="table-container form-container">
					<vue-editor v-model="ADQLQuery"></vue-editor>
				</div>
			</div>

			<div class="table-with-label mt-5">
				<div class="table-label">Messages</div>
				<div class="table-container form-container" style="text-align:left; padding-left: 10px;">
					<div style="min-height: 50px; max-height: 200px; overflow-y: auto;">
						<div v-for="(message, index) in consoleMessages" :key="index" v-html="message"></div>
					</div>
				</div>
			</div>

		</div>

		<div v-if="showForm && selectedDB === 'Photon'">

			<div style="height: 16px;"></div>
			<div class="d-flex justify-content-start">
				<div class="form-group d-inline-block mr-2">
					<label for="dateObs" style="display: block;">
						<span style="color: red;">*</span> Obs start date
					</label>
					<input v-model="dateObs" type="date" class="form-control shorter-input" id="dateObs" required>
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="timeObs" style="display: block; visibility: hidden;">timeObs</label>
					<input v-model="timeObs" type="time" class="form-control shorter-input" id="timeObs" step="1">
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="tStart" style="display: block;">
						Start MET (s)
					</label>
					<input v-model="tStart" type="text" class="form-control shorter-input" id="tStart">
				</div>

				<div class="form-group d-inline-block">
					<label for="Value" style="display: block; visibility: hidden;"></label>
				</div>
			</div>

			<div class="d-flex justify-content-start">
				<div class="form-group d-inline-block mr-2">
					<label for="dateEnd" style="display: block;">
						<span style="color: red;">*</span> Obs end date
					</label>
					<input v-model="dateEnd" type="date" class="form-control shorter-input" id="dateEnd" required>
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="Value" style="display: block; visibility: hidden;">timeEnd</label>
					<input v-model="timeEnd" type="time" class="form-control shorter-input" id="Value" step="1">
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="Value" style="display: block;">Stop MET (s)</label>
					<input v-model="tStop" type="text" class="form-control shorter-input" id="Value">
				</div>

				<div class="form-group d-inline-block">
					<label for="Value" style="display: block; visibility: hidden;"></label>
				</div>
			</div>

		</div>

		<div v-if="showForm && selectedDB === 'Spacecraft'">

			<div style="height: 16px;"></div>
			<div class="d-flex justify-content-start">
				<div class="form-group d-inline-block mr-2">
					<label for="dateObs" style="display: block;">
						<span style="color: red;">*</span> Obs start date
					</label>
					<input v-model="dateObs" type="date" class="form-control shorter-input" id="dateObs" required>
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="timeObs" style="display: block; visibility: hidden;">timeObs</label>
					<input v-model="timeObs" type="time" class="form-control shorter-input" id="timeObs" step="1">
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="tStart" style="display: block;">
						Start MET (s)
					</label>
					<input v-model="tStart" type="text" class="form-control shorter-input" id="tStart">
				</div>

				<div class="form-group d-inline-block">
					<label for="Value" style="display: block; visibility: hidden;"></label>
				</div>
			</div>

			<div class="d-flex justify-content-start">
				<div class="form-group d-inline-block mr-2">
					<label for="dateEnd" style="display: block;">
						<span style="color: red;">*</span> Obs end date
					</label>
					<input v-model="dateEnd" type="date" class="form-control shorter-input" id="dateEnd" required>
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="Value" style="display: block; visibility: hidden;">timeEnd</label>
					<input v-model="timeEnd" type="time" class="form-control shorter-input" id="Value" step="1">
				</div>

				<div class="form-group d-inline-block mr-6">
					<label for="Value" style="display: block;">Stop MET (s)</label>
					<input v-model="tStop" type="text" class="form-control shorter-input" id="Value">
				</div>

				<div class="form-group d-inline-block">
					<label for="Value" style="display: block; visibility: hidden;"></label>
				</div>
			</div>

		</div>

		<div v-if="showResults">
			<div class="table-with-label">
				<div class="table-label">Results</div>
				<div class="table-container">
					<table class="table-content">
						<thead>
							<tr>
								<th v-for="col in columnsToDisplay" :key="col">{{ col }}</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="(row, index) in mergedResults" :key="index">
								<td v-for="col in columnsToDisplay" :key="col">
									<template v-if="col === 'files'">
										<ul v-if="row.files && row.files.length">
											<li v-for="file in row.files" :key="file">
												<a :href="file" target="_blank" @click="logLinkClick(file)">{{ file }}</a>
											</li>
										</ul>
										<span v-else>No files found</span>
									</template>
									<template v-else>{{ row[col] }}</template>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>

			<div class="table-with-label mt-5">
				<div class="table-label">Messages</div>
				<div class="table-container form-container" style="text-align:left; padding-left: 10px;">
					<div style="min-height: 50px; max-height: 200px; overflow-y: auto;">
						<div v-for="(message, index) in consoleMessages" :key="index" v-html="message"></div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script>
	/**
	* FermiView.vue
	*
	* Executes ADQL queries against a backend service, resolves file URLs,
	* merges results, and can export a VOTable to an external tool.
	 */

	import axios from 'axios';
	import { VueEditor } from 'vue2-editor';
	import { mapState } from 'vuex';
	export default {
		components: {
			VueEditor
		},
		computed: {
			...mapState(['user']),
			/**
			 * Returns true if the required date inputs are present.
			 */
			areDatesFilled() {
				return !!this.dateObs && !!this.dateEnd;
			},
			/**
			 * Enables Search when dates are filled or when ADQL edit mode is active.
			 */
			isSearchEnabled() {
				return this.areDatesFilled || this.isEditingADQL;
			}
		},
		/**
		 * Component state:
		 * - UI flags (show/hide sections)
		 * - Query parameters
		 * - Results and resolved file lists
		 * - Performance metrics (PostgreSQL, Rucio, merge, render, total)
		 */
		data() {
			return {
				selectedDB: 'Photon',
				selectedRows: [],
				selectedTransitsRows: [],
				dateObs: '',
				dateEnd: '',
				timeObs: '',
				timeEnd: '',
				tStart: '',
				tStop: '',
				isEditingADQL: false,
				ADQLQuery: '',
				showForm: true,
				showDropDown: true,
				showADQLQuery: false,
				showResults: false,
				results: [],
				fileResults: {},
				consoleMessages: [],
				fermiDB: 'fermi',
				mergedResults: [],
				columnsToDisplay: ['file_name', 'file_extension', 'naxis_hdu0', 'extend', 'checksum_hdu0', 'datasum_hdu0', 'telescop', 'instrume', 'equinox', 'radecsys', 'date', 'date_obs', 'date_end', 'tstart', 'tstop', 'timesys', 'timeunit', 'gps_out', 'mjdrefi', 'mjdreff', 'observer', 'filename', 'origin', 'creator', 'version', 'proc_ver', 'naxis_hdu1', 'naxis1_hdu1', 'naxis2_hdu1', 'pcount_hdu1', 'gcount_hdu1', 'checksum_hdu1', 'datasum_hdu1', 'extname_hdu1', 'timezero', 'timeref', 'tassign', 'clockapp', 'extver', 'week', 'update_time', 'files'],
				isSearching: false,
				isFermiToolsEnabled: false,
				startSearchTime: null,
				postgresTotalTime: 0,
				rucioTotalTime: 0,
				mergeStartTime: null,
				mergeEndTime: null
			};
		},
		methods: {
			/**
			 * Appends an HTML message to the console message list.
			 */
			logToConsole(message) {
				this.consoleMessages.push(message);
			},
			/**
			 * Clears all console messages.
			 */
			clearConsole() {
				this.consoleMessages = [];
			},
			handleDropdownClick1(option) {
				this.selectedDropdownOption1 = option;
			},
			/**
			 * Validates inputs and starts query execution.
			 */
			handleSearch() {
				this.clearConsole();
				this.startSearchTime = performance.now();
				this.postgresTotalTime = 0;
				this.rucioTotalTime = 0;
				this.mergeStartTime = null;
				this.mergeEndTime = null;
				this.isFermiToolsEnabled = false;
				this.logToConsole(`<div>Search started: ${new Date().toLocaleTimeString()}</div>`);

				if (!this.ADQLQuery || !this.ADQLQuery.trim()) return;

				this.showForm = false;
				this.showDropDown = false;
				this.showADQLQuery = false;
				this.showResults = false;
				this.executeQuery();
			},
			/**
			 * Switches to ADQL editor view.
			 */
			handleADQL() {
				this.isEditingADQL = true;
				this.showADQLQuery = true;
				this.showForm = false;
				this.showDropDown = false;
				this.showResults = false;
			},
			/**
			 * Restores initial UI state and clears inputs and results.
			 */
			handleReset() {
				this.dateObs = '';
				this.dateEnd = '';
				this.timeObs = '';
				this.timeEnd = '';
				this.tStart = '';
				this.tStop = '';
				this.ADQLQuery = '';
				this.results = [];
				this.fileResults = {};
				this.showForm = true;
				this.showDropDown = true;
				this.showADQLQuery = false;
				this.showResults = false;
				this.consoleMessages = [];
				this.isEditingADQL = false;
				this.isFermiToolsEnabled = false;
			},
			/**
			 * Executes the cleaned ADQL query against the backend endpoint,
			 * resolves file URLs, and merges the output.
			 */
			async executeQuery() {

				if (this.isSearching) return;
				this.isSearching = true;

				try {

					const cleaned = this.cleanADQLQuery(this.ADQLQuery);

					if (!cleaned) {
						this.logToConsole('<div style="color:#b00020;">La query è vuota dopo la pulizia.</div>');
						return;
					}

					const pgStart = performance.now();

					const response = await axios.post('https://131.154.98.26.myip.cloud.infn.it/executeQuery', {
						query: cleaned,
						dbName: this.fermiDB,
						user: this.$store.state.user
					});

					this.postgresTotalTime += performance.now() - pgStart;

					// Normalize results
					this.results = Array.isArray(response.data) ? response.data : [];

					// Merge start
					this.mergeStartTime = performance.now();

					this.results = Array.isArray(response.data) 
						? response.data 
						: (response.data?.rows || response.data?.data || []);

					// Preload files for each did_name
					const dids = [...new Set(this.results.filter(r => r && r.did_name).map(r => r.did_name))];

					await Promise.all(
						dids.map(async did => {

							const rStart = performance.now();
							const files = await this.fetchFiles(did);
							this.rucioTotalTime += performance.now() - rStart;
							this.$set(this.fileResults, did, files);
						})
					);

					// Build merged table (DB + files)
					this.mergedResults = this.results.map(row => ({
						...row,
						files: row.did_name ? (this.fileResults[row.did_name] || []) : []
					}));

					this.showResults = true;
					this.isFermiToolsEnabled = this.mergedResults && this.mergedResults.length > 0;

					this.mergeEndTime = performance.now();
					this.$nextTick(() => {
						const renderEnd = performance.now();
						const mergeTime = (this.mergeEndTime - this.mergeStartTime).toFixed(2);
						const renderTime = (renderEnd - this.mergeEndTime).toFixed(2);
						const totalTime = (renderEnd - this.startSearchTime).toFixed(2);

						this.logToConsole(`<div>Found ${this.results.length} rows. Resolved ${dids.length} DID(s).</div>`);
						this.logToConsole(`<div>Total PostgreSQL time: ${this.postgresTotalTime.toFixed(2)} ms</div>`);
						this.logToConsole(`<div>Total Rucio time: ${this.rucioTotalTime.toFixed(2)} ms</div>`);
						this.logToConsole(`<div>Merge time: ${mergeTime} ms</div>`);
						this.logToConsole(`<div>Render time: ${renderTime} ms</div>`);
						this.logToConsole(`<div>Total time: ${totalTime} ms</div>`);
					});
				} catch (error) {
					console.error('Error executing query:', error);

					const status = error?.response?.status;
					const data = error?.response?.data;
					this.logToConsole(`<div style="color:#b00020;">
     Error ${status || ''}: ${error?.message || error}<br/>
     <pre style="white-space:pre-wrap;">${data ? JSON.stringify(data, null, 2) : ''}</pre>
					</div>`);

					} finally {
					this.isSearching = false;

					}
					},

					/**
					* Cleans and normalizes ADQL query text:
					* - Converts editor HTML content into plain text
					* - Normalizes common SQL keywords
					* - Adds simple newlines before FROM/WHERE
					*/
					cleanADQLQuery(query) {
					const tempDiv = document.createElement('div');
					tempDiv.innerHTML = query;
					let cleanText = tempDiv.textContent || tempDiv.innerText || '';

					// Normalize spaces and keywords
					const keywords = ['select','from','where','and','or','join','on','group by','order by','having','limit','offset'];
					keywords.forEach(k => {
					const re = new RegExp('\b' + k + '\b', 'gi');
					cleanText = cleanText.replace(re, k.toUpperCase());
					});
					cleanText = cleanText.replace(/\s+FROM\b/gi, '\nFROM');
					cleanText = cleanText.replace(/\s+WHERE\b/gi, '\nWHERE');

					return cleanText.trim();
					},


					/**
					* Retrieves file URLs from the backend Rucio API for a given DID.
					*/
					async fetchFiles(didName) {
					try {
					const response = await axios.get(`https://131.154.98.26.myip.cloud.infn.it/api/files?name=${encodeURIComponent(didName)}`);
					return response.data;
					} catch (error) {
					console.error('Error fetching files:', error);
					return [];
					}
					},

					/**
					* Exports the currently displayed results to the external Fermi Filters Tool.
					*
					* Workflow:
					* 1) Extract weeks from the current results.
					* 2) Query both spacecraft and photon families for those weeks.
					* 3) Resolve URLs through the Rucio service.
					* 4) Build a VOTable (one row per URL; a placeholder row if no URLs).
					* 5) POST the VOTable to the external tool endpoint.
					* 6) Open the tool UI in a new browser tab when an id is returned.
					*/
					async handleFTools() {
					try {
					if (!this.mergedResults || this.mergedResults.length === 0) {
					this.logToConsole('<div style="color:#b00020;">Nessun risultato da esportare.</div>');
					return;
					}

					// 1) Weeks from the displayed results
					const weeks = [...new Set(this.mergedResults.map(r => r.week).filter(w => w !== null && w !== undefined))];
					if (!weeks.length) {
					this.logToConsole('<div style="color:#b00020;">Nessuna "week" trovata nei risultati.</div>');
					return;
					}

					this.logToConsole('<div>Raccolta settimane e lookup PHOTON/SPACECRAFT…</div>');

					// 2) Fetch both families for the same set of weeks
					const tLookup0 = performance.now();
					const [scRows, phRows] = await Promise.all([
					this.fetchRowsByWeeks('spacecraft', weeks),
					this.fetchRowsByWeeks('photon', weeks),
					]);
					const lookupMs = (performance.now() - tLookup0).toFixed(2);
					this.logToConsole(`<div>Lookup DB completata (${scRows.length + phRows.length} righe, ${lookupMs} ms). Risoluzione URL su Rucio…</div>`);

					// 3) Resolve URLs via Rucio
					const tUrl0 = performance.now();
					const [scResolved, phResolved] = await Promise.all([
					this.resolveUrlsForRows(scRows, 'spacecraft'),
					this.resolveUrlsForRows(phRows, 'photon'),
					]);
					const urlMs = (performance.now() - tUrl0).toFixed(2);

					// 4) Build entries for VOTable (one row per URL; if zero URLs, a "No files found" row)
					const currentUser = (this.$store?.state?.user && this.$store.state.user !== 'anonymous')
					? this.$store.state.user
					: 'anonymous';

					const makeEntries = (rowsResolved, role) => {
					const out = [];
					for (const r of rowsResolved) {
					const urls = Array.isArray(r.files) ? r.files : [];
					if (urls.length) {
					for (const u of urls) {
					out.push({
					did_name: r.did_name || '',
					week: r.week ?? '',
					access_url: u,
					content_type: 'application/fits',
					semantics: '#progenitor',
					role,
					user: currentUser,
					});
					}
					} else {
					out.push({
					did_name: r.did_name || '',
					week: r.week ?? '',
					access_url: 'No files found',
					content_type: 'text/plain',
					semantics: '#aux',
					role,
					user: currentUser,
					});
					}
					}
					return out;
					};

					let entries = [
					...makeEntries(scResolved, 'spacecraft'),
					...makeEntries(phResolved, 'photon'),
					];

					// Sorting: by week, then role, then did_name
					entries.sort((a,b) => (a.week - b.week) || a.role.localeCompare(b.role) || a.did_name.localeCompare(b.did_name));

					// 5) Generate VOTable with required fields
					const esc = (s) => String(s ?? '')
					.replace(/&/g,'&amp;').replace(/</g,'&lt;')
					.replace(/>/g,'&gt;').replace(/"/g,'&quot;')
					.replace(/'/g,'&apos;');

					const votable = `<?xml version="1.0" encoding="UTF-8"?>
					<VOTABLE version="1.3" xmlns="http://www.ivoa.net/xml/VOTable/v1.3">
					<RESOURCE type="results">
					<INFO name="QUERY_STATUS" value="OK"/>
					<PARAM name="PRODUCT" datatype="char" arraysize="*" value="FERMI"/>
					<TABLE name="fermi_products">
						<FIELD name="did_name" datatype="char" arraysize="*"/>
						<FIELD name="week" datatype="int"/>
						<FIELD name="access_url" datatype="char" arraysize="*"/>
						<FIELD name="content_type" datatype="char" arraysize="*"/>
						<FIELD name="semantics" datatype="char" arraysize="*"/>
						<FIELD name="role" datatype="char" arraysize="*"/>
						<FIELD name="user" datatype="char" arraysize="*"/>
						<DATA>
							<TABLEDATA>
							${entries.map(e => `          <TR>
								<TD>${esc(e.did_name)}</TD>
								<TD>${esc(e.week)}</TD>
								<TD>${esc(e.access_url)}</TD>
								<TD>${esc(e.content_type)}</TD>
								<TD>${esc(e.semantics)}</TD>
								<TD>${esc(e.role)}</TD>
								<TD>${esc(e.user)}</TD>
							</TR>`).join('\n')}
							</TABLEDATA>
						</DATA>
					</TABLE>
					</RESOURCE>
					</VOTABLE>`;

					// 6) POST to the external tool endpoint
					this.logToConsole('<div>Invio VOTable al Fermi Filters Tool…</div>');
					const tPost0 = performance.now();
					const resp = await axios.post(
					'https://131.154.98.26.myip.cloud.infn.it/tool',
					votable,
					{ headers: { 'Content-Type': 'application/x-votable+xml' } }
					);
					const postMs = (performance.now() - tPost0).toFixed(2);

					if (resp?.data?.status === 'ok' && resp?.data?.id) {
					this.logToConsole(`<div>Tool OK (POST ${postMs} ms). id: <b>${resp.data.id}</b></div>`);

					// Automatic opening of the tool UI in a new browser tab
					const url = `http://131.154.98.245.myip.cloud.infn.it:5000/tool?id=${encodeURIComponent(resp.data.id)}`;
					window.open(url, '_blank');

					} else {
					this.logToConsole('<div>Risposta senza id dal tool.</div>');
					}

					this.logToConsole(`<div>URL risolti in ${urlMs} ms. VOTable righe: ${entries.length}.</div>`);
					} catch (e) {
					console.error('FTools error:', e);
					const status = e?.response?.status;
					const data = e?.response?.data;
					this.logToConsole(`<div style="color:#b00020;">
						FTools error ${status || ''}: ${e?.message || e}
						<pre style="white-space:pre-wrap;">${data ? (typeof data === 'string' ? data : JSON.stringify(data, null, 2)) : ''}</pre>
					</div>`);
					}
					},

					// DB query for all rows in a table (spacecraft|photon) matching a set of weeks.
					// Returns [{did_name, week}, ...]
					async fetchRowsByWeeks(table, weeks) {
					const tbl = table === 'photon' ? 'photon' : 'spacecraft';
					const inList = weeks.map(w => Number(w)).filter(Number.isFinite).join(',');
					if (!inList) return [];

					const sql = `
					SELECT did_name, week
					FROM fermi.${tbl}
					WHERE week IN (${inList})
					ORDER BY week
					`.trim();

					const res = await axios.post('https://131.154.98.26.myip.cloud.infn.it/executeQuery', {
					query: sql,
					dbName: this.fermiDB,
					user: this.$store.state.user
					});

					const rows = Array.isArray(res.data) ? res.data : (res.data?.rows || res.data?.data || []);
					return rows.map(r => ({ did_name: r.did_name, week: r.week }));
					},

					// For each row {did_name, week}, resolve URLs from Rucio.
					// Returns the same structure with .files = [url,...] or [].
					async resolveUrlsForRows(rows, role) {
					const out = [];
					for (const r of rows) {
					let files = [];
					try {
					const resp = await this.fetchFiles(r.did_name); // existing component method
					files = Array.isArray(resp) ? resp : [];
					} catch (err) {
					// Do not block the flow: explicitly handle the error and continue
					console.warn('fetchFiles failed for', r.did_name, err);
					files = [];
					}
					out.push({ ...r, files, role });
					}
					return out;
					},
					/**
					* Sends a download/log event to the backend.
					*/
					async logLinkClick(link) {
					try {
					await axios.post('https://131.154.98.26.myip.cloud.infn.it/logDownload', { user: this.$store.state.user, link })
					} catch (error) {
					console.error('Error logging link click:', error);
					}
					}
					}
					};
</script>

<style scoped>
/*
   Scoped styles for FermiView:
   - Input sizing utilities
   - Table containers and labels
   - Console panel sizing and layout helpers
 */
.form-control.short-input {
	width: 160px;
}
 .form-control.shorter-input {
	 width: 156px;
 }
 .mr-6 {
	 margin-right: 6.0rem;
 }
 label {
	 text-align: left;
 }
 .medium-input {
	 width: 190px;
 }
 .table-container {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 296px;
	 width: 1100px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-container-sources {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 343px;
	 width: 1100px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-container-transits {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 343px;
	 width: 1100px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-container-astroelementary-horizontal {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 343px;
	 width: 826px;
	 border: 1px solid lightgray;
	 padding: 10px 10px;
 }
 .table-container-console-astroelementary-horizontal {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 296px;
	 width: 826px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-container-astroelementary-vertical {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 343px;
	 width: 378px;
	 border: 1px solid lightgray;
	 padding: 10px 10px;
 }
 .table-container-console-astroelementary-vertical {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 296px;
	 width: 378px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-container-completesource-horizontal {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 343px;
	 width: 776px;
	 border: 1px solid lightgray;
	 padding: 10px 10px;
 }
 .table-container-console-completesource-horizontal {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 296px;
	 width: 776px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-container-completesource-vertical {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 343px;
	 width: 776px;
	 border: 1px solid lightgray;
	 padding: 10px 10px;
 }
 .table-container-console-completesource-vertical {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 296px;
	 width: 776px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-container-CutAndMerge {
	 overflow-x: auto;
	 overflow-y: auto;
	 max-height: 343px;
	 width: 550px;
	 border: 1px solid lightgray;
	 padding: 0px;
 }
 .table-content th, .table-content td {
	 border: 1px solid lightgray;
	 padding: 12px 16px;
	 text-align: left;
 }
 .table-content th {
	 font-weight: normal;
 }
 .table-with-label {
	 position: relative;
	 display: block;
	 margin-top: 40px;
	 margin-left: 0px;
 }
 .table-label {
	 position: absolute;
	 top: -35px;
	 left: 0;
	 background-color: white;
	 padding: 5px 10px;
	 font-weight: normal;
	 border: 1px solid lightgray;
	 border-bottom: none;
	 border-top-left-radius: 4px;
	 border-top-right-radius: 4px;
 }
 .table-with-label-CutAndMerge {
	 position: relative;
	 display: block;
	 margin-top: 40px;
	 margin-left: 0px;
 }
 .table-label-CutAndMerge {
	 position: absolute;
	 top: -19px;
	 left: 0;
	 background-color: white;
	 padding: 5px 10px;
	 font-weight: normal;
	 border: 1px solid lightgray;
	 border-bottom: none;
	 border-top-left-radius: 4px;
	 border-top-right-radius: 4px;
 }
</style>
