<template>
	<!--
		GaiaView

		UI flow summary:
		- Build an ADQL query (either via form inputs or by editing raw ADQL).
		- Execute the query against the backend.
		- Resolve Rucio file URLs for each result DID.
		- Optionally run a Cut & Merge operation via the backend merger.
	-->
	<div>

		<!-- Action toolbar -->
		<div class="d-flex justify-content-start align-items-center">
			<b-button :disabled="resolveDisabled" @click="handleResolve()" variant="light" class="mr-2">Resolve</b-button>
			<b-button @click="handleADQL()" variant="light" class="mr-2">Edit</b-button>
			<b-button :disabled="searchDisabled" @click="handleSearch()" variant="light" class="mr-2">Search</b-button>
			<b-button :disabled="selectedRows.length === 0 && selectedTransitsRows.length === 0" @click="handleCutAndMerge()" variant="light" class="mr-2">Cut & Merge</b-button>
			<b-button @click="handleReset()" variant="light" class="mr-2">Reset</b-button>
		</div>

		<!-- Dataset selector (astroelementary / completesource) -->
		<div v-if="showDropDown">

			<div class="d-flex justify-content-start align-items-center mt-2">
				<b-dropdown id="dropdown1" class="mr-2" style="margin-bottom: 20px;" :text="selectedDB" variant="light">
					<b-dropdown-item @click="handleDB('astroelementary')">astroelementary</b-dropdown-item>
					<b-dropdown-item @click="handleDB('completesource')">completesource</b-dropdown-item>
				</b-dropdown>
			</div>

		</div>

		<!-- ADQL editor and message console -->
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

		<!-- Cut & Merge output (single merged product) -->
		<div v-if="elaboratedFile" class="table-with-label-CutAndMerge">

			<div style="height: 16px;"></div>
			<div class="table-label-CutAndMerge">Cut & Merged</div>
			<div class="table-container-CutAndMerge">
				<table class="table-content">
					<thead>
						<tr>
							<th>file_name</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>
								<a href="#" @click.prevent="handleElaboratedResult(tempElaboratedFile)">
									{{ tempElaboratedFile.replace('.h5', '') }}
								</a>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div class="table-with-label mt-5">
				<div class="table-label">Messages</div>
				<div class="table-container-CutAndMerge form-container" style="text-align:left; padding-left: 10px;">
					<div style="min-height: 50px; max-height: 200px; overflow-y: auto;">
						<div v-for="(message, index) in consoleMessages" :key="index" v-html="message"></div>
					</div>
				</div>
			</div>

		</div>

		<!-- Form-driven query builder for gaia.astroelementary (transit time window) -->
		<div v-if="showForm && selectedDB === 'astroelementary'">

			<div style="height: 16px;"></div>
			<div>
				<div class="table-with-label">
					<div class="table-label">Form</div>
					<div class="table-container-astroelementary-horizontal">
						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="dateObs" style="display: block;">
									<span style="color: red;">*</span> Transit interval start
								</label>
								<input v-model="dateObs" type="date" class="form-control shorter-input" id="dateObs" required>
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="timeObs" style="display: block; visibility: hidden;">timeObs</label>
								<input v-model="timeObs" type="text" class="form-control medium-input" id="timeObs"
																       pattern="^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)\.(\d{6})$" placeholder="hh:mm:ss.mmmmmm" required>
							</div>

							<div class="form-group d-inline-block mr-2">
								<label for="dateEnd" style="display: block;">
									<span style="color: red;">*</span> Transit interval stop
								</label>
								<input v-model="dateEnd" type="date" class="form-control shorter-input" id="dateEnd" required>
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="timeEnd" style="display: block; visibility: hidden;">timeEnd</label>
								<input v-model="timeEnd" type="text" class="form-control medium-input" id="timeEnd"
																       pattern="^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)\.(\d{6})$" placeholder="hh:mm:ss.mmmmmm" required>
							</div>

						</div>
					</div>
				</div>
			</div>

			<div class="table-with-label mt-5">
				<div class="table-label">Messages</div>
				<div class="table-container-console-astroelementary-horizontal form-container" style="text-align:left; padding-left: 10px;">
					<div style="min-height: 50px; max-height: 200px; overflow-y: auto;">
						<div v-for="(message, index) in consoleMessages" :key="index" v-html="message"></div>
					</div>
				</div>
			</div>

		</div>

		<!-- Form-driven query builder for gaia.completesource (cone search + parameter ranges) -->
		<div v-if="showForm && selectedDB === 'completesource'">

			<div style="height: 16px;"></div>
			<div>
				<div class="table-with-label">
					<div class="table-label">Form</div>
					<div class="table-container-completesource-horizontal">
						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="Value" style="display: block;">objectName</label>
								<input v-model="objectName" type="text" class="form-control shorter-input" id="Value">
							</div>

							<div style="flex-grow: 0.68;"></div>

							<div class="form-group d-inline-block mr-6">
								<label for="Value" style="display: block;">sourceId</label>
								<input v-model="sourceId" type="text" class="form-control shorter-input" id="Value">
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="Value" style="display: block;">alpha</label>
								<input
										:value="formattedAlpha"
										@input="alpha = $event.target.value"
										type="text"
										class="form-control shorter-input"
										id="Value"
										/>
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="Value" style="display: block;">delta</label>
								<input
										:value="formattedDelta"
										@input="delta = $event.target.value"
										type="text"
										class="form-control shorter-input"
										id="Value"
										/>
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="Value" style="display: block;">epsilon</label>
								<input v-model="epsilon" type="text" class="form-control shorter-input" id="Value">
							</div>

							<div class="form-group d-inline-block">
								<label for="Value" style="display: block; visibility: hidden;"></label>
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">alpha</label>
								<input v-model="alphaMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 1.61364">
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="maxValue" style="display: block; visibility: hidden;">alpha</label>
								<input v-model="alphaMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 1.63109">
							</div>

							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">alphaStarError</label>
								<input v-model="alphaStarErrorMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 0.0119842">
							</div>

							<div class="form-group d-inline-block">
								<label for="maxValue" style="display: block; visibility: hidden;">alphaStarError</label>
								<input v-model="alphaStarErrorMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 971.737">
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">delta</label>
								<input v-model="deltaMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 0.389658">
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="maxValue" style="display: block; visibility: hidden;">delta</label>
								<input v-model="deltaMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 0.395537">
							</div>

							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">deltaError</label>
								<input v-model="deltaErrorMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 0.0101086">
							</div>

							<div class="form-group d-inline-block">
								<label for="maxValue" style="display: block; visibility: hidden;">deltaError</label>
								<input v-model="deltaErrorMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 734.994">
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">muAlphaStar</label>
								<input v-model="muAlphaStarMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: -280.5">
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="maxValue" style="display: block; visibility: hidden;">muAlphaStar</label>
								<input v-model="muAlphaStarMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 287.5">
							</div>

							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">muAlphaStarError</label>
								<input v-model="muAlphaStarErrorMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 0.0">
							</div>

							<div class="form-group d-inline-block">
								<label for="maxValue" style="display: block; visibility: hidden;">muAlphaStarError</label>
								<input v-model="muAlphaStarErrorMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 206.8">
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">muDelta</label>
								<input v-model="muDeltaMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: -148.85">
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="maxValue" style="display: block; visibility: hidden;">muDelta</label>
								<input v-model="muDeltaMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 200.139">
							</div>

							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">muDeltaError</label>
								<input v-model="muDeltaErrorMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 0.0">
							</div>

							<div class="form-group d-inline-block">
								<label for="maxValue" style="display: block; visibility: hidden;">muDeltaError</label>
								<input v-model="muDeltaErrorMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 206.1">
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">nuEffUsedInAstro</label>
								<input v-model="nuEffUsedInAstrometryMin" type="text" class="form-control shorter-input" id="MinValue" placeholder="Min: 0.000344563">
							</div>

							<div class="form-group d-inline-block">
								<label for="maxValue" style="display: block; visibility: hidden;">nuEffUsedInAstro</label>
								<input v-model="nuEffUsedInAstrometryMax" type="text" class="form-control shorter-input" id="MaxValue" placeholder="Max: 0.00246328">
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">radialVelocity</label>
								<input v-model="radialVelocityMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: -309.072">
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="maxValue" style="display: block; visibility: hidden;">radialVelocity</label>
								<input v-model="radialVelocityMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 316.834">
							</div>

							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">radialVelocityError</label>
								<input v-model="radialVelocityErrorMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 0.130019">
							</div>

							<div class="form-group d-inline-block">
								<label for="maxValue" style="display: block; visibility: hidden;">radialVelocityError</label>
								<input v-model="radialVelocityErrorMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 356.59">
							</div>
						</div>

						<div class="d-flex justify-content-start">
							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">varpi</label>
								<input v-model="varpiMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: -4.19415">
							</div>

							<div class="form-group d-inline-block mr-6">
								<label for="maxValue" style="display: block; visibility: hidden;">varpi</label>
								<input v-model="varpiMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 9.7622">
							</div>

							<div class="form-group d-inline-block mr-2">
								<label for="minValue" style="display: block;">varpiError</label>
								<input v-model="varpiErrorMin" type="text" class="form-control shorter-input" id="minValue" placeholder="Min: 0.0133425">
							</div>

							<div class="form-group d-inline-block">
								<label for="maxValue" style="display: block; visibility: hidden;">varpiError</label>
								<input v-model="varpiErrorMax" type="text" class="form-control shorter-input" id="maxValue" placeholder="Max: 3.13323">
							</div>

						</div>
					</div>
				</div>
			</div>

			<div class="table-with-label mt-5">
				<div class="table-label">Messages</div>
				<div class="table-container-console-completesource-horizontal form-container" style="text-align:left; padding-left: 10px;">
					<div style="min-height: 50px; max-height: 200px; overflow-y: auto;">
						<div v-for="(message, index) in consoleMessages" :key="index" v-html="message"></div>
					</div>
				</div>
			</div>

		</div>

		<div v-if="showResults && !elaboratedFile && transits && selectedDB === 'astroelementary'">

			<div style="height: 16px;"></div>
			<div>
				<div class="table-with-label">
					<div class="table-label">Transits</div>
					<div class="table-container-transits">
						<table class="table-content">
							<thead>
								<tr>
									<th>
										<input
												type="checkbox"
												@change="toggleAllTransitsRows"
												:checked="isAllTransitsRowsSelected"
												ref="selectAllTransitsRowsCheckbox"
												/>
									</th>
									<th v-for="column in columnsToDisplayTransitsForAstroelementary" :key="column">{{ column }}</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="(row, index) in transitsResults" :key="index">
									<td>
										<input type="checkbox" v-model="selectedTransitsRows" :value="index">
									</td>
									<td v-for="column in columnsToDisplayTransitsForAstroelementary" :key="column">
										<a v-if="column === 'file_name'" href="#" @click.prevent="handleResult(row[column])">
											{{ row[column] }}
										</a>
										<span v-else>{{ row[column] }}</span>
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>

		</div>

		<div v-if="showResults && !elaboratedFile && selectedDB === 'astroelementary'">

			<div style="height: 16px;"></div>
			<div>
				<div class="table-with-label">
					<div class="table-label">Sources</div>
					<div class="table-container">
						<table class="table-content">
							<thead>
								<tr>
									<th>
										<input
												type="checkbox"
												@change="toggleAllRows"
												:checked="isAllRowsSelected"
												ref="selectAllRowsCheckbox"
												/>
									</th>
									<th v-for="column in columnsToDisplay" :key="column">{{ column }}</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="(row, index) in results" :key="index">
									<td>
										<input type="checkbox" v-model="selectedRows" :value="index">
									</td>
									<td v-for="column in columnsToDisplay" :key="column">
										<a v-if="column === 'file_name'" href="#" @click.prevent="handleResult(row[column])">
											{{ row[column] }}
										</a>
										<span v-else>{{ row[column] }}</span>
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>

			<div class="table-with-label mt-5">
				<div class="table-label">Messages</div>
				<div class="table-container-sources form-container" style="text-align:left; padding-left: 10px; padding-bottom: 10px;">
					<div style="min-height: 50px; max-height: 200px; overflow-y: auto;">
						<div v-for="(message, index) in consoleMessages" :key="index" v-html="message"></div>
					</div>
				</div>
			</div>

		</div>

		<div v-if="showResults && !elaboratedFile && selectedDB === 'completesource'">

			<div style="height: 16px;"></div>
			<div>
				<div class="table-with-label">
					<div class="table-label">Sources</div>
					<div class="table-container">
						<table class="table-content">
							<thead>
								<tr>
									<th>
										<input
												type="checkbox"
												@change="toggleAllRows"
												:checked="isAllRowsSelected"
												ref="selectAllRowsCheckbox"
												/>
									</th>
									<th v-for="column in columnsToDisplay" :key="column">{{ column }}</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="(row, index) in results" :key="index">
									<td>
										<input type="checkbox" v-model="selectedRows" :value="index">
									</td>
									<td v-for="column in columnsToDisplay" :key="column">
										<a v-if="column === 'file_name'" href="#" @click.prevent="handleResult(row[column])">
											{{ row[column] }}
										</a>
										<span v-else>{{ row[column] }}</span>
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>

		</div>

		<div v-if="showResults && !elaboratedFile && transits && selectedDB === 'completesource'">

			<div style="height: 16px;"></div>
			<div>
				<div class="table-with-label">
					<div class="table-label">Transits</div>
					<div class="table-container-transits">
						<table class="table-content">
							<thead>
								<tr>
									<th>
										<input
												type="checkbox"
												@change="toggleAllTransitsRows"
												:checked="isAllTransitsRowsSelected"
												ref="selectAllTransitsRowsCheckbox"
												/>
									</th>
									<th v-for="column in columnsToDisplayTransits" :key="column">{{ column }}</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="(row, index) in transitsResults" :key="index">
									<td>
										<input type="checkbox" v-model="selectedTransitsRows" :value="index">
									</td>
									<td v-for="column in columnsToDisplayTransits" :key="column">
										<a v-if="column === 'file_name'" href="#" @click.prevent="handleResult(row[column])">
											{{ row[column] }}
										</a>
										<span v-else>{{ row[column] }}</span>
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>

			<div class="table-with-label mt-5">
				<div class="table-label">Messages</div>
				<div class="table-container-transits form-container" style="text-align:left; padding-left: 10px; padding-bottom: 10px;">
					<div style="min-height: 50px; max-height: 200px; overflow-y: auto;">
						<div v-for="(message, index) in consoleMessages" :key="index" v-html="message"></div>
					</div>
				</div>
			</div>

		</div>

	</div>
</template>

<script>
	import axios from 'axios';
	import VueEditor from 'vue2-editor';
	import { mapState } from 'vuex';


	/**
	 * GaiaView
	 *
	 * This component provides two main workflows:
	 *  - completesource: query sources and (optionally) expand to related transits.
	 *  - astroelementary: query transits and (optionally) expand to related sources.
	 *
	 * For each returned row, DID-based file URLs are resolved via the backend Rucio proxy.
	 * The "Cut & Merge" action sends a selection payload to the backend merger endpoint.
	 */
	export default {
		component: {
			VueEditor
		},
		computed: {
			formattedAlpha() {
				return this.formatSign(this.alpha);
			},
			formattedDelta() {
				return this.formatSign(this.delta);
			},
			...mapState(['user']),
			areDatesFilled() {
				return !!this.dateObs && !!this.dateEnd;
			},
			isAllRowsSelected() {
				return this.selectedRows.length === this.results.length && this.results.length > 0;
			},
			isSomeRowsSelected() {
				return this.selectedRows.length > 0 && !this.isAllRowsSelected;
			},
			isAllTransitsRowsSelected() {
				return (
					this.selectedTransitsRows.length === this.transitsResults.length &&
					this.transitsResults.length > 0
				);
			},
			isSomeTransitsRowsSelected() {
				return this.selectedTransitsRows.length > 0 && !this.isAllTransitsRowsSelected;
			}
		},
		data() {
			return {
				isEditMode: false,
				searchDisabled: false,
				resolveDisabled: false,
				ADQLDisabled: true,
				orientationDisabled: false,
				selectedDB: 'astroelementary',
				showForm: true,
				showDropDown: true,
				objectName: '',
				sourceId: '',
				alpha: '',
				delta: '',
				epsilon: '',
				alphaMin: '',
				alphaMax: '',
				alphaStarErrorMin: '',
				alphaStarErrorMax: '',
				deltaMin: '',
				deltaMax: '',
				deltaErrorMin: '',
				deltaErrorMax: '',
				muAlphaStarMin: '',
				muAlphaStarMax: '',
				muAlphaStarErrorMin: '',
				muAlphaStarErrorMax: '',
				nuEffUsedInAstrometry: '',
				radialVelocityMin: '',
				radialVelocityMax: '',
				radialVelocityErrorMin: '',
				radialVelocityErrorMax: '',
				varpiMin: '',
				varpiMax: '',
				varpiErrorMin: '',
				varpiErrorMax: '',
				ADQLQuery: '',
				showADQLQuery: false,
				showResults: false,
				didName: '',
				keyName: '',
				elaboratedFile: '',
				transits: '',
				results: [],
				transitsResults: [],
				fileKeys: [],
				fileResults: {},
				selectedRows: [],
				selectedTransitsRows: [],
				gaiaDB: 'gaia',
				consoleMessages: [],
				columnsToDisplay: ['file_name', 'source_id', 'alpha', 'alpha_star_error', 'delta', 'delta_error', 'mu_alpha_star',
					'mu_alpha_star_error', 'mu_delta', 'mu_delta_error', 'nu_eff_used_in_astrometry', 'radial_velocity',
					'radial_velocity_error', 'varpi', 'varpi_error'],
				columnsToDisplayTransits: ['file_name', 'source_id', 'transit_id', 'ac_win_coord', 'transit_time'],
				columnsToDisplayTransitsForAstroelementary: ['file_name', 'source_id', 'transit_id', 'ac_win_coord', 'transit_time'],
				showTransitSelectionDialog: false,   // Shows/hides the prompt
				dataFromFirst: [],                   // Stores the selected sources
				dataFromSecond: [],                  // Stores the selected transits
				excludedTransitIndexes: [],          // Indexes of "invalid" transits
				includedTransitIndexes: [],          // Indexes of "valid" transits
				startSearchTime: null,
				postgresTotalTime: 0,
				rucioTotalTime: 0,
				mergeStartTime: null,
				mergeEndTime: null
			};
		},
		/**
		 * Component event handlers and backend integration helpers.
		 */
		methods: {
			/**
			 * Build an ADQL query from the current form state and drive the UI to the requested view.
			 * @param {string} routeName Either 'Search' to run the query or 'ADQL' to open the editor.
			 */
			async navigateTo(routeName) {
				if (!this.isEditMode) {
					if (this.selectedDB === 'completesource') {
						this.ADQLQuery = "SELECT *";
						this.ADQLQuery += "\nFROM gaia.completesource";
						this.ADQLQuery += "\nWHERE ";
						if (this.alpha.trim() !== "") {
							this.ADQLQuery += "(completesource.alpha - " + this.alpha + ")^2 + ";
						}
						if (this.delta.trim() !== "") {
							if (this.delta < 0) {
								this.delta = Math.abs(this.delta);
								this.ADQLQuery += "(completesource.delta + " + this.delta + ")^2 <= ";
							} else {
								this.delta = Math.abs(this.delta);
								this.ADQLQuery += "(completesource.delta - " + this.delta + ")^2 <= ";
							}
						}
						const epsilonSquared = parseFloat(this.epsilon) ** 2;
						this.ADQLQuery += `${epsilonSquared};`;
						if (this.sourceId.trim() !== "") {
							this.ADQLQuery += "sourceId = " + this.sourceId + " AND ";
						}
						if (this.alphaMin.trim() !== "") {
							this.ADQLQuery += "alpha >= " + this.alphaMin + " AND ";
						}
						if (this.alphaMax.trim() !== "") {
							this.ADQLQuery += "alpha <= " + this.alphaMax + " AND ";
						}
						if (this.alphaStarErrorMin.trim() !== "") {
							this.ADQLQuery += "alphaStarError >= " + this.alphaStarErrorMin + " AND ";
						}
						if (this.alphaStarErrorMax.trim() !== "") {
							this.ADQLQuery += "alphaStarError <= " + this.alphaStarErrorMax + " AND ";
						}
						if (this.deltaMin.trim() !== "") {
							this.ADQLQuery += "delta >= " + this.deltaMin + " AND ";
						}
						if (this.deltaMax.trim() !== "") {
							this.ADQLQuery += "delta <= " + this.deltaMax +  " AND ";
						}
						if (this.deltaErrorMin.trim() !== "") {
							this.ADQLQuery += "deltaError >= " + this.deltaErrorMin + " AND ";
						}
						if (this.deltaErrorMax.trim() !== "") {
							this.ADQLQuery += "deltaError <= " + this.deltaErrorMax + " AND ";
						}
						if (this.muAlphaStarMin.trim() !== "") {
							this.ADQLQuery += "muAlphaStar >= " + this.muAlphaStarMin + " AND ";
						}
						if (this.muAlphaStarMax.trim() !== "") {
							this.ADQLQuery += "muAlphaStar <= " + this.muAlphaStarMax + " AND ";
						}
						if (this.muAlphaStarErrorMin.trim() !== "") {
							this.ADQLQuery += "muAlphaStarError >= " + this.muAlphaStarErrorMin + " AND ";
						}
						if (this.muAlphaStarErrorMax.trim() !== "") {
							this.ADQLQuery += "muAlphaStarError <= " + this.muAlphaStarErrorMax + " AND ";
						}
						if (this.nuEffUsedInAstrometry.trim() !== "") {
							this.ADQLQuery += "nuEffUsedInAstrometry = " + this.nuEffUsedInAstrometry + " AND ";
						}
						if (this.radialVelocityMin.trim() !== "") {
							this.ADQLQuery += "radialVelocity >= " + this.radialVelocityMin + " AND ";
						}
						if (this.radialVelocityMax.trim() !== "") {
							this.ADQLQuery += "radialVelocity <= " + this.radialVelocityMax + " AND ";
						}
						if (this.radialVelocityErrorMin.trim() !== "") {
							this.ADQLQuery += "radialVelocityError >= " + this.radialVelocityErrorMin + " AND ";
						}
						if (this.radialVelocityErrorMax.trim() !== "") {
							this.ADQLQuery += "radialVelocityError <= " + this.radialVelocityErrorMax + " AND ";
						}
						if (this.varpiMin.trim() !== "") {
							this.ADQLQuery += "varpi >= " + this.varpiMin + " AND ";
						}
						if (this.varpiMax.trim() !== "") {
							this.ADQLQuery += "varpi <= " + this.varpiMax + " AND ";
						}
						if (this.varpiErrorMin.trim() !== "") {
							this.ADQLQuery += "varpiError >= " + this.varpiErrorMin + " AND ";
						}
						if (this.varpiErrorMax.trim() !== "") {
							this.ADQLQuery += "varpiError <= " + this.varpiErrorMax + " AND ";
						}
						this.ADQLQuery = this.ADQLQuery.slice(0, -5);
						this.ADQLQuery += ";";
						if (this.ADQLQuery.includes("W;"))
							this.ADQLQuery = "";
					} else if (this.selectedDB === 'astroelementary') {
						this.ADQLQuery = "SELECT *";
						this.ADQLQuery += "\nFROM gaia.astroelementary";
						this.ADQLQuery += "\nWHERE ";

						const conditions = [];

						if (this.dateObs && this.timeObs) {
							const obsStart = `${this.dateObs} ${this.timeObs}`;
							conditions.push(`transit_time > '${obsStart}'`);
						}
						if (this.dateEnd && this.timeEnd) {
							const obsEnd = `${this.dateEnd} ${this.timeEnd}`;
							conditions.push(`transit_time < '${obsEnd}'`);
						}

						if (conditions.length > 0) {
							this.ADQLQuery += conditions.join(' AND ');
						} else {
							// Remove 'WHERE ' if there are no conditions
							this.ADQLQuery = this.ADQLQuery.replace('\nWHERE ', '');
						}
						this.ADQLQuery += ";";

					}
				}
				if (routeName === 'Search') {
					this.searchDisabled = true;
					this.ADQLDisabled = false;
					this.showForm = false;
					this.showDropDown = false;
					this.showADQLQuery = false;
					this.showResults = false;
					await this.executeQuery();
					this.searchDisabled = false;
					this.ADQLDisabled = false;
					this.showResults = true;
					if (this.selectedDB === 'completesource') {
						this.selectedRows = this.results.map((_, index) => index);
						this.mergeStartTime = performance.now();
						await this.handleTransits();
					} else if (this.selectedDB === 'astroelementary') {
						this.selectedTransitsRows = this.transitsResults.map((_, index) => index);
						this.mergeStartTime = performance.now();
						await this.handleSources();
					}

				} else if (routeName === 'ADQL') {
					this.searchDisabled = false;
					this.ADQLDisabled = true;
					this.showForm = false;
					this.showADQLQuery = true;
					this.showResults = false;
				}
			},
			formatSign(value) {
				const strValue = value.toString();
				if (strValue.startsWith('+')) {
					return strValue.slice(1); // Remove the leading '+' sign
				}
				return strValue;
			},
			logToConsole(message) {
				// Append a message to the console
				this.consoleMessages.push(message);
			},
			clearConsole() {
				// Clear the console
				this.consoleMessages = [];
			},
			/**
			 * Execute the current ADQL query against the backend and resolve file URLs for returned DIDs.
			 * Updates either `results` (sources) or `transitsResults` depending on the selected table.
			 * Also accumulates basic timing information for PostgreSQL and Rucio requests.
			 */
			async executeQuery() {
				try {
					if (this.ADQLQuery.toLowerCase().includes('astroelementary')) {
						this.selectedDB = 'astroelementary';
						this.transits = true;
					} else if (this.ADQLQuery.toLowerCase().includes('completesource')) {
						this.selectedDB = 'completesource';
						this.transits = false;
					} else {
						console.warn('Nessuna tabella riconosciuta nella query. Assicurati che la query contenga "astroelementary" o "completesource".');
						return;
					}
					this.ADQLQuery = this.cleanADQLQuery(this.ADQLQuery);

					if (this.selectedDB === 'astroelementary') {
						this.ADQLQuery = this.ADQLQuery.replace(/SELECT \*/, "SELECT *, to_char(transit_time AT TIME ZONE 'UTC' AT TIME ZONE '+00', 'YYYY-MM-DD HH24:MI:SS.US') as transit_time_str");
					}

					const pgStart = performance.now();
					const response = await axios.post('https://131.154.98.26.myip.cloud.infn.it/executeQuery', {
						query: this.ADQLQuery,
						dbName: this.gaiaDB,
						user: this.$store.state.user
					});

					this.postgresTotalTime += performance.now() - pgStart;

					if (this.selectedDB === 'completesource') {
						const dataToSend = [];
						this.results = response.data;
						for (let i = 0; i < this.results.length; i++) {
							if (this.results[i].did_name) {
								const didName = this.results[i].did_name;
								const sourceId = this.results[i].source_id;
								const keyName = this.results[i].key_name;
								const rucioStart = performance.now();
								const files = await this.getFilesFromRucio(didName);
								this.rucioTotalTime += performance.now() - rucioStart;
								this.$set(this.fileResults, didName, files);
								dataToSend.push({
									didName: didName,
									sourceId: sourceId,
									keyName: keyName
								});
							}
						}



					} else if (this.selectedDB === 'astroelementary') {
						const dataToSend = [];
						this.transitsResults = response.data.map(row => ({
							...row,
							transit_time: row.transit_time_str || row.transit_time
						}));

						for (let i = 0; i < this.transitsResults.length; i++) {
							const trow = this.transitsResults[i];
							const transitId = trow.transit_id;

							const crossmatchQuery = `SELECT source_id FROM gaia.crossmatch WHERE transit_id = ${transitId};`;

							try {
								const pgLoopStart = performance.now();
								const crossmatchResponse = await axios.post(
									'https://131.154.98.26.myip.cloud.infn.it/executeQuery',
									{
										query: crossmatchQuery,
										dbName: this.gaiaDB,
										user: this.$store.state.user
									}
								);


								this.postgresTotalTime += performance.now() - pgLoopStart;

								// If at least one record is found, assign it
								if (crossmatchResponse.data.length > 0) {
									trow.source_id = crossmatchResponse.data[0].source_id;
								} else {
									trow.source_id = null;
								}
							} catch (err) {
								console.error(`Errore crossmatch per transit_id=${transitId}`, err);
								trow.source_id = null;
							}
						}

						for (let i = 0; i < this.results.length; i++) {
							if (this.transitsResults[i].did_name) {
								const didName = this.transitsResults[i].did_name;
								const keyName = this.transitsResults[i].key_name;
								const rucioStart = performance.now();
								const files = await this.getFilesFromRucio(didName);
								this.rucioTotalTime += performance.now() - rucioStart;
								this.$set(this.fileResults, didName, files);
								dataToSend.push({
									didName: didName,
									keyName: keyName
								});
							}
						}



					}
					if (Object.keys(this.fileResults).length === 0) {
						console.error('No did_name found');
					}
				} catch (error) {
					console.error('Error executing query:', error);
				}
			},
			/**
			 * Send the Cut & Merge payload to the backend merger service.
			 * @param {{data: Array<Object>, type: string}} dataFiles Selection payload for the merger.
			 * @returns {Promise<any>} Backend response (typically a DID or filename for the merged product).
			 */
			async sendDataToPython(dataFiles) {
				console.error('Dati da mandare a Python: ', dataFiles);
				try {
					const response = await axios.post('https://131.154.98.26.myip.cloud.infn.it/gaiaMerger', dataFiles);
					return response.data;
				} catch (error) {
					console.error('Error sending data to Python:', error);
					return [];
				}
			},
			/**
			 * Resolve the list of downloadable URLs for a given DID via the backend Rucio proxy endpoint.
			 * @param {string} didName Rucio DID to resolve.
			 * @returns {Promise<string[]>} Array of resolved URLs (may be empty).
			 */
			async getFilesFromRucio(didName) {
				try {
					if (!didName) {
						throw new Error('No did_name found');
					}
					const response = await axios.get(`https://131.154.98.26.myip.cloud.infn.it/api/files?name=${encodeURIComponent(didName)}`);
					return response.data;
				} catch (error) {
					console.error('Error getting files from Rucio:', error);
					return [];
				}
			},
			async logDownload(link) {
				try {
					await axios.post('https://131.154.98.26.myip.cloud.infn.it/logDownload', {
						user: this.$store.state.user,
						link: link
					});
				} catch (error) {
					console.error('Error logging the download:', error);
				}
			},
			async handleResult(fileName) {
				const correspondingDidName = this.results.find(result => result.file_name === fileName)?.did_name;
				if (correspondingDidName && this.fileResults[correspondingDidName]) {
					const fileUrl = this.fileResults[correspondingDidName][0];
					if (fileUrl) {
						try {
							await this.logDownload(fileUrl);
						} catch (error) {
							console.error("Error saving log:", error);
						}
						const link = document.createElement('a');
						link.href = fileUrl;
						link.download = fileUrl.split('/').pop();
						document.body.appendChild(link);
						link.click();
						document.body.removeChild(link);
					} else {
						console.error("No URL found:", fileName);
					}
				} else {
					console.error("No file found:", fileName);
				}
			},
			async handleElaboratedResult() {
				const link = document.createElement('a');
				link.href = this.elaboratedFile;
				link.download = this.tempElaboratedFile.split('/').pop();
				document.body.appendChild(link);
				link.click();
				document.body.removeChild(link);
			},
			/**
			 * Build a selection payload from the current table selections and invoke the merger workflow.
			 * Handles the special case where selected sources and transits do not share a common source_id.
			 */
			async handleCutAndMerge() {
				const dataToSend = {
					data: [],
					type: ''
				};

				const hasSelectedRows = this.selectedRows.length > 0;
				const hasSelectedTransitsRows = this.selectedTransitsRows.length > 0;

				if (hasSelectedRows && !hasSelectedTransitsRows) {
					dataToSend.type = 'sources';
					dataToSend.data = this.selectedRows.map(index => {
						const row = this.results[index];
						return {
							didName: row.did_name,
							sourceId: row.source_id,
							keyName: row.key_name,
						};
					});
				} else if (!hasSelectedRows && hasSelectedTransitsRows) {
					dataToSend.type = 'transits';
					dataToSend.data = this.selectedTransitsRows.map(index => {
						const row = this.transitsResults[index];
						return {
							didName: row.did_name,
							sourceId: row.source_id,
							transitId: row.transit_id,
							keyName: row.key_name,
						};
					});
				} else if (hasSelectedRows && hasSelectedTransitsRows) {
					dataToSend.type = 'both';
					const dataFromFirstTable = this.selectedRows.map(index => {
						const row = this.results[index];
						return {
							didName: row.did_name,
							sourceId: row.source_id,
							keyName: row.key_name,
						};
					});
					const dataFromSecondTable = this.selectedTransitsRows.map(index => {
						const row = this.transitsResults[index];
						return {
							didName: row.did_name,
							sourceId: row.source_id,
							transitId: row.transit_id,
							keyName: row.key_name,
						};
					});

					// Add a same-source_id consistency check
					const sourceIdsFromFirst = dataFromFirstTable.map(item => item.sourceId);
					const sourceIdsFromSecond = dataFromSecondTable.map(item => item.sourceId);

					// If there is no shared source_id, stop and show an error in the console
					const matchFound = sourceIdsFromFirst.some(sid => sourceIdsFromSecond.includes(sid));
					if (!matchFound) {
						this.logToConsole(`

  <div style="margin-top: 4px;">
    No transit for that source!<br/>
    Do you want to automatically select all the correct transits?
  </div>

  <button 
    id="yesBtn" 
    class="btn btn-sm btn-light rounded"
    style="margin-right: 8px; margin-top: 4px;"
  >
    Yes
  </button>
  <button 
    id="noBtn" 
    class="btn btn-sm btn-light rounded" 
    style="margin-right: 8px; margin-top: 4px;"
  >
    No
  </button>
      `);

						this.dataFromFirst = dataFromFirstTable;
						this.dataFromSecond = dataFromSecondTable;

						// Compute indexes of excluded (invalid) and included (valid) transits
						this.excludedTransitIndexes = [];
						this.includedTransitIndexes = [];
						dataFromSecondTable.forEach((transitObj, idx) => {
							if (!sourceIdsFromFirst.includes(transitObj.sourceId)) {
								this.excludedTransitIndexes.push(this.selectedTransitsRows[idx]);
							} else {
								this.includedTransitIndexes.push(this.selectedTransitsRows[idx]);
							}
						});

						setTimeout(() => {
							const yesBtn = document.getElementById('yesBtn');
							const noBtn = document.getElementById('noBtn');
							if (yesBtn) {
								yesBtn.addEventListener('click', () => {
									this.onYesClick();
								});
							}
							if (noBtn) {
								noBtn.addEventListener('click', () => {
									this.onNoClick();
								});
							}
						}, 50);

						return; 
					}

					dataToSend.data = [...dataFromFirstTable, ...dataFromSecondTable];
				} else {
					return;
				}

				// If everything is OK, send the payload to Python
				try {
					const tempElaboratedFile = await this.sendDataToPython(dataToSend);
					this.tempElaboratedFile = tempElaboratedFile;
					const elaboratedFile = await this.getFilesFromRucio(tempElaboratedFile);
					this.elaboratedFile = elaboratedFile;
					this.showResults = false;
					this.showADQLQuery = false;
				} catch (error) {
					console.error('Error sending data to Python:', error);
				} finally {
					this.searchDisabled = true;
					this.ADQLDisabled = true;
					this.selectedRows = [];
					this.selectedTransitsRows = [];
				}
			},
			/**
			 * Expand the currently selected transits into their corresponding completesource rows (via crossmatch).
			 * Also resolves file URLs for each resulting DID and records timing metrics.
			 */
			async handleSources() {
				try {
					// Collect all selected transit_id values
					const selectedTransitIds = this.transitsResults.map(transit => transit.transit_id);

					if (selectedTransitIds.length === 0) {
						console.warn("No transit_id selected or available.");
						return;
					}

					let allCompleteSourceResults = [];

					for (const transitId of selectedTransitIds) {
						// Build the query to fetch data from completesource
						const completeSourceQuery = `
	SELECT completesource.*
	FROM gaia.astroelementary
	INNER JOIN gaia.crossmatch ON gaia.astroelementary.transit_id = gaia.crossmatch.transit_id
	INNER JOIN gaia.completesource ON gaia.crossmatch.source_id = gaia.completesource.source_id
	WHERE gaia.astroelementary.transit_id = ${transitId};
      `;

						// Run the query for the current transit_id
						const completeSourceResponse = await axios.post('https://131.154.98.26.myip.cloud.infn.it/executeQuery', {
							query: completeSourceQuery,
							dbName: this.gaiaDB,
							user: this.$store.state.user
						});

						// Append results to the global list
						const resultsWithTransitId = completeSourceResponse.data.map(row => ({
							...row,
							transit_id: transitId // Attach transit_id for reference
						}));

						allCompleteSourceResults = allCompleteSourceResults.concat(resultsWithTransitId);
					}

					// Store results and update the table
					this.results = allCompleteSourceResults;


					for (const row of this.results) {
						if (row.did_name) {
							const rucioStart = performance.now();
							const files = await this.getFilesFromRucio(row.did_name);
							this.rucioTotalTime += performance.now() - rucioStart;
							this.$set(this.fileResults, row.did_name, files);
						}
					}




					this.selectedTransitsRows = [];


					this.showADQLQuery = false;
					this.showResults = true;

					this.mergeEndTime = performance.now();
					const mergeTime = (this.mergeEndTime - this.mergeStartTime).toFixed(2);

					this.$nextTick(() => {
						const renderEnd = performance.now();
						const renderTime = (renderEnd - this.mergeEndTime).toFixed(2);
						const totalTime = (renderEnd - this.startSearchTime).toFixed(2);

						this.logToConsole(`<div>Total PostgreSQL time: ${this.postgresTotalTime.toFixed(2)} ms</div>`);
						this.logToConsole(`<div>Total Rucio time: ${this.rucioTotalTime.toFixed(2)} ms</div>`);
						this.logToConsole(`<div>Merge time: ${mergeTime} ms</div>`);
						this.logToConsole(`<div>Render time: ${renderTime} ms</div>`);
						this.logToConsole(`<div>Total time: ${totalTime} ms</div>`);
					});


				} catch (error) {
					console.error("Errore durante la gestione dei dati da completesource:", error);
				}
			},
			/**
			 * Expand the currently selected sources into their corresponding astroelementary transits (via crossmatch).
			 * Also formats the transit time and records timing metrics.
			 */
			async handleTransits() {
				try {
					const selectedSourceIds = this.selectedRows.map(index => this.results[index].source_id);

					let allAstroElementaryResults = [];

					for (const sourceId of selectedSourceIds) {
						const crossmatchQuery = `SELECT transit_id FROM gaia.crossmatch WHERE source_id = ${sourceId};`;
						const pgLoopStart = performance.now();
						const crossmatchResponse = await axios.post('https://131.154.98.26.myip.cloud.infn.it/executeQuery', {
							query: crossmatchQuery,
							dbName: this.gaiaDB,
							user: this.$store.state.user
						});
						this.postgresTotalTime += performance.now() - pgLoopStart;

						const transitIds = crossmatchResponse.data.map(row => row.transit_id);

						for (const transitId of transitIds) {
							const astroElementaryQuery = `SELECT *,
	  to_char(transit_time AT TIME ZONE 'UTC' AT TIME ZONE '+00', 'YYYY-MM-DD HH24:MI:SS.US') as transit_time_str
	  FROM gaia.astroelementary WHERE transit_id = ${transitId};
	`;

							const astroElementaryResponse = await axios.post('https://131.154.98.26.myip.cloud.infn.it/executeQuery', {
								query: astroElementaryQuery,
								dbName: this.gaiaDB,
								user: this.$store.state.user
							});

							const resultsWithTransitTime = astroElementaryResponse.data.map(row => ({
								...row,
								transit_time: row.transit_time_str,
								source_id: sourceId
							}));

							allAstroElementaryResults = allAstroElementaryResults.concat(resultsWithTransitTime);
						}
					}

					this.transitsResults = allAstroElementaryResults;
					this.selectedRows = [];

					this.showADQLQuery = false;
					this.transits = true;

					this.mergeEndTime = performance.now();
					const mergeTime = (this.mergeEndTime - this.mergeStartTime).toFixed(2);

					this.$nextTick(() => {
						const renderEnd = performance.now();
						const renderTime = (renderEnd - this.mergeEndTime).toFixed(2);
						const totalTime = (renderEnd - this.startSearchTime).toFixed(2);

						this.logToConsole(`<div>Total PostgreSQL time: ${this.postgresTotalTime.toFixed(2)} ms</div>`);
						this.logToConsole(`<div>Total Rucio time: ${this.rucioTotalTime.toFixed(2)} ms</div>`);
						this.logToConsole(`<div>Merge time: ${mergeTime} ms</div>`);
						this.logToConsole(`<div>Render time: ${renderTime} ms</div>`);
						this.logToConsole(`<div>Total time: ${totalTime} ms</div>`);
					});



				} catch (error) {
					console.error("Errore durante la gestione dei transits:", error);
				}
			},
			handleDB(option) {
				this.selectedDB = option;
			},
			/**
			 * Resolve an object name to (alpha, delta) coordinates using the CDS Sesame service.
			 * Also derives an epsilon search radius based on the returned positional errors (errRAmas/errDEmas).
			 */
			handleResolve() {
				const objectName = this.objectName.trim();

				if (!objectName) {
					console.error('Il campo objectName è vuoto.');
					return;
				}

				const url = `https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/NSV?${encodeURIComponent(objectName)}`;

				axios.get(url)
					.then(response => {
						const parser = new DOMParser();
						const xmlDoc = parser.parseFromString(response.data, "application/xml");

						const jradegNode = xmlDoc.getElementsByTagName('jradeg')[0];
						const jdedegNode = xmlDoc.getElementsByTagName('jdedeg')[0];

						if (jradegNode && jdedegNode) {
							this.alpha = jradegNode.textContent;
							this.delta = jdedegNode.textContent;

							const errRAmasNode = xmlDoc.getElementsByTagName('errRAmas')[0];
							const errDEmasNode = xmlDoc.getElementsByTagName('errDEmas')[0];

							if (errRAmasNode && errDEmasNode) {
								const errRAmas = parseFloat(errRAmasNode.textContent);
								const errDEmas = parseFloat(errDEmasNode.textContent);

								const epsilon = Math.max(errRAmas, errDEmas) / (1000 * 3600);
								this.epsilon = epsilon;
							}
						} else {
							console.error('Alpha e delta non trovati nella risposta.');
						}
					})
					.catch(error => {
						console.error('Errore durante la risoluzione del nome dell\'oggetto:', error);
					});
			},
			handleSearch() {
				this.isEditingADQL = false;

				this.startSearchTime = performance.now();
				this.postgresTotalTime = 0;
				this.rucioTotalTime = 0;
				this.logToConsole(`<div>Search started: ${new Date().toLocaleTimeString()}</div>`);
				console.error("Stored query when pressing Search: ", this.ADQLQuery);


				this.navigateTo('Search');
			},
			handleADQL() {
				this.isEditingADQL = true;
				this.isEditMode = true;
				console.error("Query salvata da ADQL Editor: ", this.ADQLQuery);
				this.navigateTo('ADQL');
				this.showConcatenatedResult = true;
				if (event && event.target) {
					event.target.blur();
				}
			},
			handleReset() {
				this.isEditMode = false;
				this.searchDisabled = false;
				this.resolveDisabled = false;
				this.ADQLDisabled = true;
				this.orientationDisabled = false;
				this.selectedDB = 'astroelementary';
				this.showForm = true;
				this.showDropDown = true;
				this.objectName = '';
				this.sourceId = '';
				this.alpha = '';
				this.delta = '';
				this.epsilon = '';
				this.alphaMin = '';
				this.alphaMax = '';
				this.alphaStarErrorMin = '';
				this.alphaStarErrorMax = '';
				this.deltaMin = '';
				this.deltaMax = '';
				this.deltaErrorMin = '';
				this.deltaErrorMax = '';
				this.muAlphaStarMin = '';
				this.muAlphaStarMax = '';
				this.muAlphaStarErrorMin = '';
				this.muAlphaStarErrorMax = '';
				this.nuEffUsedInAstrometry = '';
				this.radialVelocityMin = '';
				this.radialVelocityMax = '';
				this.radialVelocityErrorMin = '';
				this.radialVelocityErrorMax = '';
				this.varpiMin = '';
				this.varpiMax = '';
				this.varpiErrorMin = '';
				this.varpiErrorMax = '';
				this.ADQLQuery = '';
				this.showADQLQuery = false;
				this.showResults = false;
				this.didName = '';
				this.keyName = '';
				this.elaboratedFile = '';
				this.transits = '';
				this.results = [];
				this.transitsResults = [];
				this.fileKeys = [];
				this.fileResults = {};
				this.selectedRows = [];
				this.selectedTransitsRows = [];
				this.consoleMessages = [];
				this.startSearchTime = null;
				this.postgresTotalTime = 0;
				this.rucioTotalTime = 0;
				this.mergeStartTime = null;
				this.mergeEndTime = null;
			},
			/**
			 * Normalize the ADQL query by stripping HTML, uppercasing common keywords, and adding line breaks.
			 * @param {string} query Raw query content (possibly containing HTML from the editor).
			 * @returns {string} Normalized query text.
			 */
			cleanADQLQuery(query) {
				const tempDiv = document.createElement('div');
				tempDiv.innerHTML = query;
				let cleanText = tempDiv.textContent || tempDiv.innerText || '';
				const keywords = ['select', 'from', 'where', 'and', 'or', 'join', 'on', 'group by', 'order by', 'having', 'limit', 'offset'];
				keywords.forEach(keyword => {
					const regex = new RegExp('\\b' + keyword + '\\b', 'gi');
					cleanText = cleanText.replace(regex, keyword.toUpperCase());
				});
				cleanText = cleanText.replace(/\s+FROM\b/gi, '\nFROM');
				cleanText = cleanText.replace(/\s+WHERE\b/gi, '\nWHERE');
				return cleanText;
			},
			toggleAllRows() {
				if (this.isAllRowsSelected) {
					this.selectedRows = [];
				} else {
					this.selectedRows = this.results.map((_, index) => index);
				}
			},
			toggleAllTransitsRows() {
				if (this.isAllTransitsRowsSelected) {
					this.selectedTransitsRows = [];
				} else {
					this.selectedTransitsRows = this.transitsResults.map((_, index) => index);
				}
			},
			onNoClick() {
				// 1) Remove invalid transits from the selection
				this.selectedTransitsRows = this.selectedTransitsRows.filter(
					rowIndex => !this.excludedTransitIndexes.includes(rowIndex)
				);

				// 2) Close the prompt
				this.showTransitSelectionDialog = false;

				// 3) Reset helper variables
				this.dataFromFirst = [];
				this.dataFromSecond = [];
				this.excludedTransitIndexes = [];
				this.includedTransitIndexes = [];

				this.clearConsole(); // Remove ALL messages
				this.showTransitSelectionDialog = false;
			},

			onYesClick() {
				// 1) Remove invalid transits
				this.selectedTransitsRows = this.selectedTransitsRows.filter(
					rowIndex => !this.excludedTransitIndexes.includes(rowIndex)
				);

				// 2) Identify the valid source_id values (from the selected sources)
				const sourceIdsFromFirst = this.dataFromFirst.map(item => item.sourceId);

				// 3) Walk through transitsResults and select transits that
				//    match one of the "valid" source_id values
				this.transitsResults.forEach((row, index) => {
					// If row.source_id is in sourceIdsFromFirst
					if (sourceIdsFromFirst.includes(row.source_id)) {
						// and it was not already selected
						if (!this.selectedTransitsRows.includes(index)) {
							this.selectedTransitsRows.push(index);
						}
					}
				});

				// 4) Close the prompt and reset helper variables
				this.showTransitSelectionDialog = false;
				this.dataFromFirst = [];
				this.dataFromSecond = [];
				this.excludedTransitIndexes = [];
				this.includedTransitIndexes = [];

				this.clearConsole(); // Remove ALL messages
				this.showTransitSelectionDialog = false;
			},

			editorToolbarOptions: [
				['bold', 'italic', 'underline', 'strike'],
				['blockquote', 'code-block'],
				[{ 'header': 1 }, { 'header': 2 }],
				[{ 'list': 'ordered' }, { 'list': 'bullet' }],
				[{ 'script': 'sub' }, { 'script': 'super' }],
				[{ 'indent': '-1' }, { 'indent': '+1' }],
				[{ 'direction': 'rtl' }],
				[{ 'size': ['small', false, 'large', 'huge'] }],
				[{ 'header': [1, 2, 3, 4, 5, 6, false] }],
				[{ 'color': [] }, { 'background': [] }],
				[{ 'font': [] }],
				[{ 'align': [] }],
				['clean'],
				['link', 'image', 'video']
			]
		},
		watch: {
			selectedRows() {
				const checkbox = this.$refs.selectAllRowsCheckbox;
				if (checkbox) {
					checkbox.indeterminate = this.isSomeRowsSelected;
				}
			},
			selectedTransitsRows() {
				const checkbox = this.$refs.selectAllTransitsRowsCheckbox;
				if (checkbox) {
					checkbox.indeterminate = this.isSomeTransitsRowsSelected;
				}
			},
		}
	};
</script>

<style scoped>
/*
 * Layout notes:
 *  - Containers use fixed widths to keep tables readable on wide screens.
 *  - Vertical scrolling is enabled for result sets and message consoles.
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

