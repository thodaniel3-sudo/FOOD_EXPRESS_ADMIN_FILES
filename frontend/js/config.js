"use strict";

/*
 * ============================================================
 * FOOD EXPRESS
 * FRONTEND APPLICATION CONFIGURATION
 * ============================================================
 *
 * FILE:
 *     frontend/js/config.js
 *
 * PURPOSE:
 *     Central configuration for the Food Express frontend.
 *
 * IMPORTANT:
 *     NEVER put:
 *
 *     - SUPABASE_SERVICE_ROLE_KEY
 *     - RESEND_API_KEY
 *     - PAYSTACK_SECRET_KEY
 *     - database passwords
 *     - any backend secret
 *
 *     in this file.
 *
 * This file is SAFE for frontend use.
 *
 * ============================================================
 */


/* ============================================================
   ENVIRONMENT DETECTION
   ============================================================ */

const isLocalhost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";


/* ============================================================
   API URLS
   ============================================================ */

/*
 * LOCAL DEVELOPMENT
 *
 * Backend:
 *     http://localhost:5000
 *
 * API:
 *     http://localhost:5000/api
 */

const LOCAL_API_BASE_URL =
    "http://localhost:5000/api";


/*
 * PRODUCTION
 *
 * IMPORTANT:
 * Replace this with your REAL Render backend URL
 * when Food Express is deployed.
 *
 * Example:
 *
 * https://food-express-api.onrender.com/api
 */

const PRODUCTION_API_BASE_URL =
    "https://YOUR-REAL-FOOD-EXPRESS-SERVER.onrender.com/api";


/* ============================================================
   SELECT API BASE URL
   ============================================================ */

const API_BASE_URL =
    isLocalhost
        ? LOCAL_API_BASE_URL
        : PRODUCTION_API_BASE_URL;


/* ============================================================
   APPLICATION CONFIGURATION
   ============================================================ */

const APP_CONFIG = Object.freeze({

    /*
     * Main backend API
     */
    API_BASE_URL,


    /*
     * Frontend environment
     */
    ENVIRONMENT:
        isLocalhost
            ? "development"
            : "production",


    /*
     * Application name
     */
    APP_NAME:
        "Food Express",


    /*
     * API request timeout
     */
    API_TIMEOUT:
        30000

});


/* ============================================================
   DEBUG INFORMATION
   ============================================================ */

console.log(
    `[Food Express] Frontend environment: ${APP_CONFIG.ENVIRONMENT}`
);

console.log(
    `[Food Express] API: ${APP_CONFIG.API_BASE_URL}`
);