'use strict';

/* ============================================================
   PLIDAS / FOOD EXPRESS
   ADMIN AUTHENTICATION GUARD
   ============================================================

   Purpose:
   - Prevent direct access to admin-dashboard.html
   - Check whether an admin session exists
   - Verify the stored admin profile
   - Verify the role is actually "admin"
   - Verify the account status is "active"
   - Redirect unauthorized users to admin-login.html

   IMPORTANT:
   This is a frontend protection layer.
   Real security must ALSO be enforced by the backend/API.
   ============================================================ */


/* ============================================================
   CONFIGURATION
   ============================================================ */

const ADMIN_LOGIN_PAGE =
    './admin-login.html';

const ADMIN_DASHBOARD_PAGE =
    './admin-dashboard.html';

const API_BASE_URL =
    'http://localhost:5000';


/* ============================================================
   STORAGE KEYS
   ============================================================ */

const ADMIN_TOKEN_KEY =
    'plidas_admin_token';

const ADMIN_REFRESH_TOKEN_KEY =
    'plidas_admin_refresh_token';

const ADMIN_EXPIRES_AT_KEY =
    'plidas_admin_expires_at';

const ADMIN_EXPIRES_IN_KEY =
    'plidas_admin_expires_in';

const ADMIN_AUTHENTICATED_KEY =
    'plidas_admin_authenticated';

const ADMIN_PROFILE_KEY =
    'plidas_admin';


/* ============================================================
   GET ADMIN SESSION FROM STORAGE
   ============================================================ */

function getAdminStorage() {

    /*
     * Check sessionStorage first.
     * Then check localStorage.
     */

    const sessionToken =
        sessionStorage.getItem(
            ADMIN_TOKEN_KEY
        );

    if (sessionToken) {

        return sessionStorage;

    }


    const localToken =
        localStorage.getItem(
            ADMIN_TOKEN_KEY
        );

    if (localToken) {

        return localStorage;

    }


    return null;
}


/* ============================================================
   GET ADMIN TOKEN
   ============================================================ */

function getAdminToken() {

    const storage =
        getAdminStorage();

    if (!storage) {

        return null;

    }


    return storage.getItem(
        ADMIN_TOKEN_KEY
    );
}


/* ============================================================
   GET ADMIN PROFILE
   ============================================================ */

function getStoredAdminProfile() {

    const storage =
        getAdminStorage();

    if (!storage) {

        return null;

    }


    const profile =
        storage.getItem(
            ADMIN_PROFILE_KEY
        );


    if (!profile) {

        return null;

    }


    try {

        return JSON.parse(profile);

    } catch (error) {

        console.error(
            'Invalid stored admin profile:',
            error
        );

        return null;

    }
}


/* ============================================================
   CLEAR ADMIN SESSION
   ============================================================ */

function clearAdminSession() {

    const storages = [
        localStorage,
        sessionStorage
    ];


    storages.forEach(
        (storage) => {

            storage.removeItem(
                ADMIN_TOKEN_KEY
            );

            storage.removeItem(
                ADMIN_REFRESH_TOKEN_KEY
            );

            storage.removeItem(
                ADMIN_EXPIRES_AT_KEY
            );

            storage.removeItem(
                ADMIN_EXPIRES_IN_KEY
            );

            storage.removeItem(
                ADMIN_AUTHENTICATED_KEY
            );

            storage.removeItem(
                ADMIN_PROFILE_KEY
            );

        }
    );

}


/* ============================================================
   REDIRECT TO ADMIN LOGIN
   ============================================================ */

function redirectToAdminLogin() {

    clearAdminSession();

    const currentPage =
        window.location.pathname;

    /*
     * Prevent unnecessary redirect loops.
     */

    if (
        !currentPage.endsWith(
            'admin-login.html'
        )
    ) {

        window.location.replace(
            ADMIN_LOGIN_PAGE
        );

    }

}


/* ============================================================
   CHECK STORED ADMIN PROFILE
   ============================================================ */

function isValidAdminProfile(
    admin
) {

    if (!admin) {

        return false;

    }


    if (!admin.id) {

        return false;

    }


    if (!admin.email) {

        return false;

    }


    if (
        String(admin.role)
            .toLowerCase()
        !== 'admin'
    ) {

        return false;

    }


    if (
        String(admin.status)
            .toLowerCase()
        !== 'active'
    ) {

        return false;

    }


    return true;

}


/* ============================================================
   CHECK TOKEN EXPIRATION
   ============================================================ */

function isTokenExpired() {

    const storage =
        getAdminStorage();

    if (!storage) {

        return true;

    }


    const expiresAt =
        storage.getItem(
            ADMIN_EXPIRES_AT_KEY
        );


    /*
     * If no expiration information exists,
     * allow the backend verification to decide.
     */

    if (!expiresAt) {

        return false;

    }


    const expiration =
        Number(expiresAt);


    if (
        !Number.isFinite(
            expiration
        )
    ) {

        return true;

    }


    /*
     * Supabase expires_at is Unix time in seconds.
     */

    const currentTime =
        Math.floor(
            Date.now() / 1000
        );


    return currentTime >= expiration;

}


/* ============================================================
   VERIFY ADMIN SESSION WITH BACKEND
   ============================================================ */

async function verifyAdminWithServer() {

    const token =
        getAdminToken();


    if (!token) {

        return false;

    }


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/admin/me`,
                {

                    method: 'GET',

                    headers: {

                        'Authorization':
                            `Bearer ${token}`,

                        'Content-Type':
                            'application/json'

                    }

                }
            );


        if (!response.ok) {

            return false;

        }


        const data =
            await response.json();


        if (
            !data ||
            !data.success ||
            !data.admin
        ) {

            return false;

        }


        if (
            String(data.admin.role)
                .toLowerCase()
            !== 'admin'
        ) {

            return false;

        }


        if (
            String(data.admin.status)
                .toLowerCase()
            !== 'active'
        ) {

            return false;

        }


        /*
         * Update the stored admin profile
         * with the server-confirmed profile.
         */

        const storage =
            getAdminStorage();


        if (storage) {

            storage.setItem(
                ADMIN_PROFILE_KEY,
                JSON.stringify(
                    data.admin
                )
            );

        }


        return true;

    } catch (error) {

        console.error(
            'Admin server verification failed:',
            error
        );

        return false;

    }

}


/* ============================================================
   MAIN ADMIN GUARD
   ============================================================ */

async function protectAdminPage() {

    /*
     * STEP 1
     * Check whether an authentication token exists.
     */

    const token =
        getAdminToken();


    if (!token) {

        redirectToAdminLogin();

        return false;

    }


    /*
     * STEP 2
     * Check stored authentication flag.
     */

    const authenticated =
        (
            localStorage.getItem(
                ADMIN_AUTHENTICATED_KEY
            ) === 'true'
        ) ||
        (
            sessionStorage.getItem(
                ADMIN_AUTHENTICATED_KEY
            ) === 'true'
        );


    if (!authenticated) {

        redirectToAdminLogin();

        return false;

    }


    /*
     * STEP 3
     * Check stored admin profile.
     */

    const admin =
        getStoredAdminProfile();


    if (
        !isValidAdminProfile(
            admin
        )
    ) {

        redirectToAdminLogin();

        return false;

    }


    /*
     * STEP 4
     * Check token expiration.
     */

    if (
        isTokenExpired()
    ) {

        console.warn(
            'Admin session has expired.'
        );

        redirectToAdminLogin();

        return false;

    }


    /*
     * STEP 5
     * Verify the admin against
     * the backend.
     *
     * This is the important server-side
     * confirmation.
     */

    const serverVerified =
        await verifyAdminWithServer();


    if (!serverVerified) {

        console.warn(
            'Admin session could not be verified by server.'
        );

        redirectToAdminLogin();

        return false;

    }


    /*
     * STEP 6
     * Access granted.
     */

    console.log(
        'Admin authentication verified.'
    );

    return true;

}


/* ============================================================
   RUN GUARD
   ============================================================ */

document.addEventListener(
    'DOMContentLoaded',
    async () => {

        await protectAdminPage();

    }
);


/* ============================================================
   PREVENT BACK-FORWARD CACHE BYPASS
   ============================================================ */

window.addEventListener(
    'pageshow',
    async (event) => {

        if (
            event.persisted
        ) {

            await protectAdminPage();

        }

    }
);