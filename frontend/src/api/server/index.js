/**
 * Server API client implementation.
 *
 * This module provides HTTP communication with the backend
 * using Axios. It centralizes:
 *
 * - Request execution
 * - Global loading state management
 * - Error handling and toast notifications
 *
 * The base API URL is provided via environment configuration.
 */

const BASE_API_URL = process.env.VUE_APP_API_BASE_URL;

import axios from 'axios';
import store from '../../store';
import main from '../../main';

/**
 * Generic API request wrapper.
 *
 * Responsibilities:
 * - Optionally toggles global loading state
 * - Executes Axios request
 * - Normalizes 204 responses
 * - Handles validation and generic errors
 *
 * @param {Object} options - Axios request configuration object
 * @param {Boolean} showLoading - Whether to toggle global loading state
 * @param {Boolean} handleValidationErrors - Whether to return validation errors (HTTP 400)
 * @param {Boolean} handleAllErrors - Whether to propagate all errors to caller
 * @returns {Promise<Object>}
 */
function apiRequest(options, showLoading = true, handleValidationErrors = false, handleAllErrors = false) {
  if (showLoading) {
    store.commit('setLoading', true);
  }

  return new Promise((resolve, reject) => {
    axios(options)
      .then(response => {

        /**
         * Normalizes empty (204 No Content) responses.
         */
        if (response.status === 204) {
          resolve({});
        } else {
          resolve(response.data);
        }

        if (showLoading) {
          store.commit('setLoading', false);
        }
      })
      .catch(error => {

        /**
         * If full error handling is delegated to the caller,
         * propagate the error directly.
         */
        if (handleAllErrors) {
          reject(error);
        } else {
          if (showLoading) {
            store.commit('setLoading', false);
          }

          /**
           * Handles validation errors (HTTP 400).
           */
          if (handleValidationErrors && error.response && error.response.status === 400) {
            reject(error.response.data);
          } else {
            /**
             * Displays a user-facing error toast.
             */
            main.showError(getErrorMessage(error));
          }
        }
      });
  });
}

/**
 * Extracts a human-readable error message from an Axios error object.
 *
 * @param {Object} error - Axios error object
 * @returns {String}
 */
function getErrorMessage(error) {
  if (error.response && error.response.data && error.response.data.message) {
    return error.response.data.message;
  } else if (error.message) {
    return error.message;
  } else {
    return 'Unknown error';
  }
}

/**
 * Exported API methods.
 *
 * Each method wraps a backend endpoint and delegates execution
 * to the generic apiRequest function.
 */
export default {

  /**
   * Retrieves authenticated user information from the backend.
   *
   * Endpoint: GET /user
   */
  getUserInfo() {
    let url = BASE_API_URL + 'user';
    return apiRequest({
      method: 'GET',
      url: url,
      withCredentials: true,
      headers: {
        'Cache-Control': 'no-cache'
      }
    }, false, false);
  },

  /**
   * Sends a keepalive request to maintain session validity.
   *
   * Endpoint: GET /keepalive
   */
  keepalive() {
    let url = BASE_API_URL + 'keepalive';
    return apiRequest({
      method: 'GET',
      url: url,
      withCredentials: true,
      headers: {
        'Cache-Control': 'no-cache'
      }
    }, false, false);
  },

  /**
   * Creates a new issue using form data.
   *
   * Endpoint: POST /create-issue
   *
   * @param {Object} formData - Payload submitted to backend
   */
  createIssue(formData) {
    let url = BASE_API_URL + 'create-issue';
    return apiRequest({
      method: 'POST',
      url: url,
      withCredentials: true,
      headers: {
        'Cache-Control': 'no-cache'
      },
      data: formData
    });
  }
}
