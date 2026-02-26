/**
 * Vue Router configuration.
 *
 * This module:
 * - Registers VueRouter as a Vue plugin.
 * - Defines all application routes.
 * - Maps URL paths to their corresponding view components.
 *
 * The router controls navigation between the main
 * application sections (Data, Help, Settings, Fermi, Gaia, Pluto, Ramses).
 */

import Vue from 'vue'
import VueRouter from 'vue-router'
import MainForm from '../components/MainForm.vue';
import HelpView from '../components/HelpView.vue';
import SettingsView from '../components/SettingsView.vue';
import FermiView from '../components/FermiView.vue';
import GaiaView from '../components/GaiaView.vue';
import PlutoView from '../components/PlutoView.vue';
import RamsesView from '../components/RamsesView.vue';

/**
 * Installs VueRouter plugin.
 */
Vue.use(VueRouter)

/**
 * Application route definitions.
 *
 * Each route maps a URL path to a specific view component.
 */
const routes = [
  {  
    /**
     * Root path redirects to the main data view.
     */
    path: '/',
    redirect: '/data/'
  },
  {
    path: '/data/',
    name: 'data',
    component: MainForm
  },
  {
    path: '/help',
    name: 'Help',
    component: HelpView
  },
  {
    path: '/settings',
    name: 'Settings',
    component: SettingsView
  },
  {
    path: '/fermi',
    name: 'Fermi',
    component: FermiView
  },
  {
    path: '/gaia',
    name: 'Gaia',
    component: GaiaView
  },
  {
    path: '/pluto',
    name: 'Pluto',
    component: PlutoView
  },
  {
    path: '/ramses',
    name: 'Ramses',
    component: RamsesView
  }
]

/**
 * Creates the VueRouter instance.
 *
 * History mode is currently disabled (default hash mode is used).
 */
const router = new VueRouter({
  //mode: 'history',
  //base: process.env.BASE_URL,
  routes
})

/**
 * Exports the configured router instance.
 */
export default router
