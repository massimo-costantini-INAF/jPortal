/**
 * BootstrapVue plugin registration.
 *
 * This module:
 * - Imports Bootstrap and BootstrapVue styles.
 * - Registers BootstrapVue globally in the Vue application.
 *
 * By importing this file in main.js, all BootstrapVue
 * components and styling utilities become available
 * throughout the application.
 */

import Vue from 'vue';

import { BootstrapVue } from 'bootstrap-vue';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-vue/dist/bootstrap-vue.css';

/**
 * Registers BootstrapVue as a global Vue plugin.
 */
Vue.use(BootstrapVue);
