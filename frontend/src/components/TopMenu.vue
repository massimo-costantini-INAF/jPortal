<!--
  TopMenu.vue

  Main layout component of the application.

  Responsibilities:
  - Render the top navigation bar
  - Handle user login/logout display
  - Provide the left sidebar navigation
  - Manage active folder highlighting
  - Render the current route via <router-view>
-->
<template>
 <div>

  <!--
    Top navigation bar.

    Displays:
    - Application brand
    - Login button (if user is anonymous)
    - Username dropdown with logout (if authenticated)
  -->
  <b-navbar toggleable="lg" type="dark" id="top-menu">
    <b-navbar-brand href="#/" class="d-none d-md-block text-dark brand-title">
      <unicon
        name="bars"
        class="icon"
        fill="grey"
        style="margin-right: 6px; margin-top: -3px;">
      </unicon>
      Spoke 3 Portal
    </b-navbar-brand>

    <b-navbar-nav class="ml-auto">
      <!-- Show login link if user is anonymous -->
      <b-nav-item
        href="login"
        class="mr-4 text-dark font-normal"
        v-if="user === 'anonymous'">

        <unicon
          name="user"
          class="icon"
          fill="grey"
          style="margin-right: 6px; margin-top: -3px;">
        </unicon>

        Login
      </b-nav-item>

      <!-- Show username dropdown if user is authenticated -->
      <b-nav-item-dropdown
        :text="user"
        right
        v-if="user !== 'anonymous'">

        <b-dropdown-item href="vlkb-logout">
          Logout
        </b-dropdown-item>
      </b-nav-item-dropdown>
    </b-navbar-nav>
  </b-navbar>

  <!--
    Left sidebar navigation.

    Sections:
    - Help
    - Settings
    - Observation (Fermi, Gaia)
    - Simulation (Pluto, Ramses)

    Folder icons toggle between open/closed depending on active route.
  -->
  <div class="sidebar">

    <div @click="navigateTo('Help')" class="sidebar-item">
      <unicon
        name="question-circle"
        class="icon"
        fill="grey"
        style="margin-right: 6px; margin-top: -3px;">
      </unicon>
      Help
    </div>

    <div @click="navigateTo('Settings')" class="sidebar-item">
      <unicon
        name="wrench"
        class="icon"
        fill="grey"
        style="margin-right: 6px; margin-top: -3px;">
      </unicon>
      Settings
    </div>

    <div class="sidebar-divider">
      <span class="Observation">Observation</span>
    </div>

    <div @click="navigateTo('Fermi')" class="sidebar-item">
      <unicon
        :name="folders['Fermi'] ? 'folder-open' : 'folder'"
        class="icon"
        fill="grey"
        style="margin-right: 6px; margin-top: -6px;">
      </unicon>
      Fermi
    </div>

    <div @click="navigateTo('Gaia')" class="sidebar-item">
      <unicon
        :name="folders['Gaia'] ? 'folder-open' : 'folder'"
        class="icon"
        fill="grey"
        style="margin-right: 6px; margin-top: -6px;">
      </unicon>
      Gaia
    </div>

    <div class="sidebar-divider">
      <span class="Simulation">Simulation</span>
    </div>

    <div @click="navigateTo('Pluto')" class="sidebar-item">
      <unicon
        :name="folders['Pluto'] ? 'folder-open' : 'folder'"
        class="icon"
        fill="grey"
        style="margin-right: 6px; margin-top: -6px;">
      </unicon>
      Pluto
    </div>

    <div @click="navigateTo('Ramses')" class="sidebar-item">
      <unicon
        :name="folders['Ramses'] ? 'folder-open' : 'folder'"
        class="icon"
        fill="grey"
        style="margin-right: 6px; margin-top: -6px;">
      </unicon>
      Ramses
    </div>

  </div>

  <!-- Vertical divider between sidebar and main content -->
  <div class="vertical-bar"></div>

  <!--
    Main content area.

    Vue Router dynamically renders the active route component here.
  -->
  <div class="main-content">
    <router-view></router-view>
  </div>

 </div>
</template>

<script>
import { mapState } from 'vuex';

export default {

  /**
   * Computed properties
   *
   * - user: retrieved from Vuex store
   *   Used to determine authentication state in the navbar.
   */
  computed: {
    ...mapState(['user'])
  },

  /**
   * Local component state.
   *
   * folders:
   * Tracks which sidebar section is currently active.
   * Used to toggle folder icons (open/closed).
   */
  data() {
    return {
      folders: {
        Fermi: false,
        Gaia: false,
        Pluto: false,
        Ramses: false
      }
    };
  },

  methods: {

    /**
     * Navigate to a named route.
     *
     * @param {string} routeName - Name of the Vue Router route.
     *
     * Behavior:
     * - Pushes the route using Vue Router
     * - Updates folder state to highlight the active section
     */
    navigateTo(routeName) {
      this.$router.push({ name: routeName });

      for (const folder in this.folders) {
        if (Object.prototype.hasOwnProperty.call(this.folders, folder)) {
          this.folders[folder] = folder === routeName;
        }
      }
    }
  }
}
</script>

<style>
/*
  Top navigation bar styling
*/
#top-menu {
  background-color: #EDEDED;
  margin-bottom: 20px;
}

#top-menu .navbar-nav .nav-item a {
  color: black !important;
  font-weight: normal !important;
}

/*
  Brand title positioning
*/
.brand-title {
  position: absolute;
  top: 10px;
  left: 18px;
  margin-left: 20px;
  font-size: 1.2rem;
}

/*
  Sidebar layout
*/
.sidebar {
  width: 200px;
  background-color: transparent;
  padding: 20px;
  position: absolute;
  height: 100%;
}

.sidebar-item {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 10px 15px;
  height: 40px;
  position: relative;
}

.sidebar-item:hover {
  background-color: #ddd;
}

/*
  Section divider styling
*/
.sidebar-divider {
  margin-top: 10px;
  margin-bottom: 10px;
}

.sidebar-divider .Observation,
.sidebar-divider .Simulation {
  display: block;
  font-style: italic;
  margin-top: 5px;
  font-size: 0.9em;
  color: #777;
  background-color: #fff;
}

/*
  Vertical separator between sidebar and main content
*/
.vertical-bar {
  position: fixed;
  top: 56px;
  left: 180px;
  bottom: 0;
  width: 1px;
  background-color: #EDEDED;
  z-index: 9999;
}

/*
  Main content area layout
*/
.main-content {
  margin-left: 220px;
  padding: 20px;
}
</style>
