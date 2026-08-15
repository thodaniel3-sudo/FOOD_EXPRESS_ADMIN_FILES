'use strict';

/* ============================================================
   PLIDAS
   ADMIN LOGIN
   ============================================================ */


const API_BASE_URL =
    'http://localhost:5000';


const ADMIN_LOGIN_ENDPOINT =
    `${API_BASE_URL}/api/admin/login`;


/* ============================================================
   DOM
   ============================================================ */

const form =
    document.getElementById('adminLoginForm');

const emailInput =
    document.getElementById('email');

const passwordInput =
    document.getElementById('password');

const rememberMe =
    document.getElementById('rememberMe');

const togglePassword =
    document.getElementById('togglePassword');

const loginButton =
    document.getElementById('loginButton');

const buttonText =
    document.getElementById('buttonText');

const loginError =
    document.getElementById('loginError');

const loginSuccess =
    document.getElementById('loginSuccess');

const forgotPassword =
    document.getElementById('forgotPassword');

const year =
    document.getElementById('year');


/* ============================================================
   YEAR
   ============================================================ */

if (year) {

    year.textContent =
        new Date().getFullYear();

}


/* ============================================================
   PASSWORD TOGGLE
   ============================================================ */

if (togglePassword) {

    togglePassword.addEventListener(
        'click',
        () => {

            if (
                passwordInput.type ===
                'password'
            ) {

                passwordInput.type =
                    'text';

                togglePassword.textContent =
                    '🙈';

                togglePassword.setAttribute(
                    'aria-label',
                    'Hide password'
                );

            } else {

                passwordInput.type =
                    'password';

                togglePassword.textContent =
                    '👁';

                togglePassword.setAttribute(
                    'aria-label',
                    'Show password'
                );

            }

        }
    );

}


/* ============================================================
   MESSAGES
   ============================================================ */

function clearMessages() {

    loginError.style.display =
        'none';

    loginSuccess.style.display =
        'none';

    loginError.textContent =
        '';

    loginSuccess.textContent =
        '';

}


function showError(message) {

    loginSuccess.style.display =
        'none';

    loginError.textContent =
        message;

    loginError.style.display =
        'block';

}


function showSuccess(message) {

    loginError.style.display =
        'none';

    loginSuccess.textContent =
        message;

    loginSuccess.style.display =
        'block';

}


/* ============================================================
   LOADING
   ============================================================ */

function setLoading(loading) {

    loginButton.disabled =
        loading;


    if (loading) {

        loginButton.classList.add(
            'loading'
        );

        buttonText.textContent =
            'Signing in...';

    } else {

        loginButton.classList.remove(
            'loading'
        );

        buttonText.textContent =
            'Sign In as Administrator';

    }

}


/* ============================================================
   STORAGE CLEANUP
   ============================================================ */

function clearAdminStorage() {

    localStorage.removeItem(
        'plidas_admin_token'
    );

    localStorage.removeItem(
        'plidas_admin_refresh_token'
    );

    localStorage.removeItem(
        'plidas_admin_expires_at'
    );

    localStorage.removeItem(
        'plidas_admin_expires_in'
    );

    localStorage.removeItem(
        'plidas_admin'
    );

    localStorage.removeItem(
        'plidas_admin_authenticated'
    );


    sessionStorage.removeItem(
        'plidas_admin_token'
    );

    sessionStorage.removeItem(
        'plidas_admin_refresh_token'
    );

    sessionStorage.removeItem(
        'plidas_admin_expires_at'
    );

    sessionStorage.removeItem(
        'plidas_admin_expires_in'
    );

    sessionStorage.removeItem(
        'plidas_admin'
    );

    sessionStorage.removeItem(
        'plidas_admin_authenticated'
    );

}


/* ============================================================
   LOGIN
   ============================================================ */

if (form) {

    form.addEventListener(
        'submit',
        async (event) => {

            event.preventDefault();

            clearMessages();


            const email =
                emailInput.value
                    .trim()
                    .toLowerCase();


            const password =
                passwordInput.value;


            /* ----------------------------------------------
               VALIDATION
               ---------------------------------------------- */

            if (!email) {

                showError(
                    'Please enter the administrator email address.'
                );

                emailInput.focus();

                return;

            }


            if (!password) {

                showError(
                    'Please enter the administrator password.'
                );

                passwordInput.focus();

                return;

            }


            setLoading(true);


            try {

                const response =
                    await fetch(
                        ADMIN_LOGIN_ENDPOINT,
                        {

                            method:
                                'POST',

                            headers: {

                                'Content-Type':
                                    'application/json'

                            },

                            body:
                                JSON.stringify({

                                    email,

                                    password

                                })

                        }
                    );


                let data = {};


                try {

                    data =
                        await response.json();

                } catch (parseError) {

                    console.error(
                        'Invalid server response:',
                        parseError
                    );

                }


                console.log(
                    'Admin login response:',
                    data
                );


                /* ------------------------------------------
                   SERVER ERROR
                   ------------------------------------------ */

                if (!response.ok) {

                    showError(
                        data.message ||
                        'Administrator login failed.'
                    );

                    setLoading(false);

                    return;

                }


                /* ------------------------------------------
                   SUCCESS VALIDATION
                   ------------------------------------------ */

                if (
                    !data.success ||
                    data.code !==
                    'ADMIN_LOGIN_SUCCESS'
                ) {

                    showError(
                        data.message ||
                        'Administrator login failed.'
                    );

                    setLoading(false);

                    return;

                }


                /* ------------------------------------------
                   SECURITY CHECK
                   ------------------------------------------ */

                if (
                    !data.admin ||
                    data.admin.role !== 'admin'
                ) {

                    showError(
                        'Administrator authorization failed.'
                    );

                    setLoading(false);

                    return;

                }


                if (
                    data.admin.status !==
                    'active'
                ) {

                    showError(
                        'This administrator account is inactive.'
                    );

                    setLoading(false);

                    return;

                }


                /* ------------------------------------------
                   GET SESSION
                   ------------------------------------------ */

                const accessToken =
                    data.session?.access_token;


                const refreshToken =
                    data.session?.refresh_token;


                const expiresAt =
                    data.session?.expires_at;


                const expiresIn =
                    data.session?.expires_in;


                if (!accessToken) {

                    showError(
                        'Login succeeded, but no authentication token was returned.'
                    );

                    setLoading(false);

                    return;

                }


                /* ------------------------------------------
                   STORAGE
                   ------------------------------------------ */

                clearAdminStorage();


                const storage =
                    rememberMe.checked
                        ? localStorage
                        : sessionStorage;


                storage.setItem(
                    'plidas_admin_token',
                    accessToken
                );


                storage.setItem(
                    'plidas_admin_authenticated',
                    'true'
                );


                storage.setItem(
                    'plidas_admin_refresh_token',
                    refreshToken || ''
                );


                storage.setItem(
                    'plidas_admin_expires_at',
                    String(
                        expiresAt || ''
                    )
                );


                storage.setItem(
                    'plidas_admin_expires_in',
                    String(
                        expiresIn || ''
                    )
                );


                storage.setItem(
                    'plidas_admin',
                    JSON.stringify(
                        data.admin
                    )
                );


                /* ------------------------------------------
                   SUCCESS
                   ------------------------------------------ */

                showSuccess(
                    'Administrator login successful. Redirecting...'
                );


                setTimeout(
                    () => {

                        window.location.href =
                            './admin-dashboard.html';

                    },
                    700
                );


            } catch (error) {

                console.error(
                    'Admin login error:',
                    error
                );


                showError(
                    'Unable to connect to the server. Please make sure the backend is running.'
                );


                setLoading(false);

            }

        }
    );

}


/* ============================================================
   FORGOT PASSWORD
   ============================================================ */

if (forgotPassword) {

    forgotPassword.addEventListener(
        'click',
        (event) => {

            event.preventDefault();

            showError(
                'Administrator password reset has not been connected yet.'
            );

        }
    );

}