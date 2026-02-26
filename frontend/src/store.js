/**
 * Global Vuex store configuration.
 *
 * Responsibilities:
 * - Maintains global application state.
 * - Manages user authentication information.
 * - Provides centralized state mutations and actions.
 */

import Vue from 'vue'
import Vuex from 'vuex'
import client from 'api-client'

/**
 * Registers Vuex as a Vue plugin.
 */
Vue.use(Vuex)

/**
 * Creates and exports the main Vuex store instance.
 */
export default new Vuex.Store({

  /**
   * Global application state.
   *
   * loading:
   *   Indicates whether the application is currently loading data.
   *
   * user:
   *   Stores the username of the authenticated user.
   */
  state: {
    loading: true,
    user: 'anonymous'
  },

  /**
   * Computed-style accessors for state values.
   * Currently not defined.
   */
  getters: {
  },

  /**
   * Synchronous state mutation handlers.
   */
  mutations: {

    /**
     * Updates the global loading flag.
     *
     * @param {Object} state - Vuex state object.
     * @param {Boolean} loading - New loading state.
     */
    setLoading(state, loading) {
      state.loading = loading;
    },

    /**
     * Updates the authenticated username.
     *
     * @param {Object} state - Vuex state object.
     * @param {String} username - Authenticated username.
     */
    setUsername(state, username) {
      state.user = username;
    }
  },

  /**
   * Asynchronous actions that may commit mutations.
   */
  actions: {

    /**
     * Loads authenticated user information from the backend.
     *
     * Dispatch flow:
     * - Calls client.getUserInfo()
     * - Commits the returned username to the store
     */
    loadUserInfo({ commit }) {
      client.getUserInfo()
        .then(res => commit('setUsername', res.username));
    }
  },

  /**
   * Vuex modules (none defined).
   */
  modules: {
  }
})
