<template>
  <!--
    Root component of the Vue application.

    This component renders the main layout container
    and includes the TopMenu component.
  -->
  <div id="app">
    <TopMenu />
</template>

<script>
/**
 * Root Vue component (App.vue).
 *
 * Responsibilities:
 * - Mounts the main application layout.
 * - Loads authenticated user information at startup.
 * - Periodically triggers backend keepalive to maintain session validity.
 */

import { mapState } from 'vuex'
import TopMenu from './components/TopMenu.vue'
import client from 'api-client'

export default {
  /**
   * Component name used by Vue DevTools and internal debugging.
   */
  name: 'App',

  /**
   * Maps global Vuex state properties to component computed properties.
   *
   * loading:
   *   Indicates whether the application is currently in a loading state.
   */
  computed: mapState({
    loading: state => state.loading
  }),

  /**
   * Registers child components used within this template.
   */
  components: {
    TopMenu
  },

  /**
   * Lifecycle hook executed after the component is mounted.
   *
   * Actions performed:
   * - Dispatches the 'loadUserInfo' action to retrieve authenticated user data.
   * - Starts a periodic keepalive request every 60 seconds
   *   to prevent session expiration.
   */
  mounted() {
    this.$store.dispatch('loadUserInfo');
    setInterval(client.keepalive, 60000);
  }
}
</script>

<style>
/*
  Global styles applied to the root application container.
*/

#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
}

/*
  Navigation styling.
*/
nav {
  padding: 30px;
}

nav a {
  font-weight: bold;
  color: #2c3e50;
}

nav a.router-link-exact-active {
  color: #42b983;
}

/*
  Footer layout helpers.
*/
#footer-fix {
  display: block;
  width: 100%;
  height: 100px;
}

#site-footer {
  color: #666;
  border-top: 1px #e7e7e7 solid;
  background-color: #f8f8f8;
  padding: 5px 0;
  position: fixed;
  bottom: 0;
  right: 0;
  left: 0;
}
</style>
