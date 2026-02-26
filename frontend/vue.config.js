/**
 * Vue CLI configuration file.
 *
 * This configuration:
 * - Defines the public path used when building the application.
 * - Dynamically sets a webpack alias for the API client implementation
 *   based on the VUE_APP_API_CLIENT environment variable.
 *
 * The alias "api-client" is resolved at build time to:
 *   src/api/<VUE_APP_API_CLIENT>
 *
 * This allows selecting different API client implementations
 * (e.g., server, mock, etc.) without modifying source code.
 */

const path = require('path');

const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  publicPath: '',
  //transpileDependencies: true,
  chainWebpack: config => {
    /**
     * Reads the API client mode from environment variables.
     */
    const apiClient = process.env.VUE_APP_API_CLIENT

    /**
     * Defines a webpack alias named "api-client".
     * The alias points to the API implementation folder
     * selected via environment configuration.
     */
    config.resolve.alias.set(
      'api-client',
      path.resolve(__dirname, `src/api/${apiClient}`)
    )
  }
})
