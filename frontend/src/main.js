/**
 * Application entry point (main.js).
 *
 * Responsibilities:
 * - Imports and configures core Vue dependencies.
 * - Registers global plugins and UI libraries.
 * - Instantiates the root Vue application.
 * - Exposes utility methods for global toast notifications.
 */

import Vue from 'vue'
import App from './App.vue'
import store from './store.js'
import router from './router'
import './plugins/bootstrap-vue'
import { BootstrapVue } from 'bootstrap-vue'
import Unicon from 'vue-unicons/dist/vue-unicons-vue2.umd';
import { uniBars, uniFolder, uniFolderOpen, uniQuestionCircle, uniUser, uniWrench } from 'vue-unicons/dist/icons'
import VueEditor from 'vue2-editor'

/**
 * Registers selected icon components for use across the application.
 */
Unicon.add([uniBars, uniFolder, uniFolderOpen, uniQuestionCircle, uniUser, uniWrench])

/**
 * Registers BootstrapVue for UI components and styling.
 */
Vue.use(BootstrapVue)

/**
 * Disables production tip message in console.
 */
Vue.config.productionTip = false

/**
 * Registers icon and rich text editor plugins globally.
 */
Vue.use(Unicon)
Vue.use(VueEditor)

/**
 * Sets the document title.
 */
document.title = 'jPortal';

/**
 * Creates and mounts the root Vue instance.
 *
 * Injected modules:
 * - store: Vuex state management
 * - router: Vue Router instance
 */
let vm = new Vue({
  store,
  router,
  render: h => h(App)
}).$mount('#app')

/**
 * Exports global helper methods for displaying toast notifications.
 *
 * Methods:
 * - showError(message): Displays an error toast.
 * - showInfo(message): Displays an informational toast.
 */
export default {
  showError(message) {
    vm.$bvToast.toast(message, {
      title: 'Error',
      variant: 'danger',
      solid: true
    });
  },
  showInfo(message) {
    vm.$bvToast.toast(message, {
      title: 'Info',
      variant: 'info',
      solid: true
    });
  }
}
