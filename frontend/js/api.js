"use strict";

const API = (() => {

    async function request(endpoint, options = {}) {

        const {
            method = "GET",
            body = null,
            headers = {},
            signal = undefined
        } = options;

        const requestHeaders = {
            "Accept": "application/json",
            ...headers
        };

        if (body !== null) {
            requestHeaders["Content-Type"] = "application/json";
        }

        const response = await fetch(
            `${APP_CONFIG.API_BASE_URL}${endpoint}`,
            {
                method,
                headers: requestHeaders,
                credentials: "include",
                body: body !== null ? JSON.stringify(body) : undefined,
                signal
            }
        );

        let data = null;

        try {
            data = await response.json();
        } catch {
            data = null;
        }

        if (!response.ok) {

            const error = new Error(
                data?.message || "Something went wrong. Please try again."
            );

            error.status = response.status;
            error.code = data?.code || "REQUEST_FAILED";

            throw error;
        }

        return data;
    }

    return Object.freeze({

        register(data) {
            return request("/auth/register", {
                method: "POST",
                body: data
            });
        },

        login(data) {
            return request("/auth/login", {
                method: "POST",
                body: data
            });
        },

        logout() {
            return request("/auth/logout", {
                method: "POST"
            });
        },

        getCurrentUser() {
            return request("/auth/me");
        },

        forgotPassword(email) {
            return request("/auth/forgot-password", {
                method: "POST",
                body: {
                    email
                }
            });
        },

        resetPassword(token, password) {
            return request("/auth/reset-password", {
                method: "POST",
                body: {
                    token,
                    password
                }
            });
        },

        resendVerification(email) {
            return request("/auth/resend-verification", {
                method: "POST",
                body: {
                    email
                }
            });"use strict";

/*
 * ============================================================
 * FOOD EXPRESS
 * CENTRAL FRONTEND API CLIENT
 * ============================================================
 *
 * FILE:
 *     frontend/js/api.js
 *
 * PURPOSE:
 *     Provides one centralized interface for communication
 *     between the Food Express frontend and backend.
 *
 * BACKEND:
 *     Node.js + Express
 *
 * DATABASE:
 *     Supabase
 *
 * ============================================================
 *
 * IMPORTANT:
 *
 * Frontend pages should NOT repeatedly write:
 *
 *     fetch("http://localhost:5000/api/...")
 *
 * Instead they should use:
 *
 *     API.customers.login(...)
 *     API.products.list(...)
 *     API.orders.create(...)
 *     API.payments.initialize(...)
 *
 * This keeps the application organized and easier to maintain.
 *
 * ============================================================
 */


/* ============================================================
   API CONFIGURATION
   ============================================================ */

const API_BASE_URL =
    window.APP_CONFIG?.API_BASE_URL ||
    "http://localhost:5000/api";


const API_TIMEOUT =
    window.APP_CONFIG?.API_TIMEOUT ||
    30000;


/* ============================================================
   CORE REQUEST FUNCTION
   ============================================================ */

async function request(endpoint, options = {}) {

    const {
        method = "GET",
        body = null,
        headers = {},
        signal = undefined
    } = options;


    /* --------------------------------------------------------
       REQUEST CONTROLLER
    -------------------------------------------------------- */

    const controller =
        new AbortController();


    let timeoutId;


    if (!signal) {

        timeoutId =
            setTimeout(
                () => controller.abort(),
                API_TIMEOUT
            );

    }


    /* --------------------------------------------------------
       HEADERS
    -------------------------------------------------------- */

    const requestHeaders = {

        "Accept":
            "application/json",

        ...headers

    };


    /*
     * Only add JSON content type when a body exists.
     */

    if (body !== null) {

        requestHeaders["Content-Type"] =
            "application/json";

    }


    /* --------------------------------------------------------
       FETCH
    -------------------------------------------------------- */

    let response;


    try {

        response = await fetch(

            `${API_BASE_URL}${endpoint}`,

            {

                method,

                headers:
                    requestHeaders,

                credentials:
                    "include",

                body:
                    body !== null
                        ? JSON.stringify(body)
                        : undefined,

                signal:
                    signal || controller.signal

            }

        );

    } catch (error) {

        if (error.name === "AbortError") {

            const timeoutError =
                new Error(
                    "The request timed out. Please check your connection and try again."
                );

            timeoutError.code =
                "REQUEST_TIMEOUT";

            timeoutError.status =
                408;

            throw timeoutError;

        }


        const networkError =
            new Error(
                "Unable to connect to the Food Express server. Please make sure the backend is running."
            );

        networkError.code =
            "NETWORK_ERROR";

        networkError.status =
            0;

        throw networkError;

    } finally {

        if (timeoutId) {

            clearTimeout(timeoutId);

        }

    }


    /* --------------------------------------------------------
       READ RESPONSE
    -------------------------------------------------------- */

    let data = null;


    try {

        data =
            await response.json();

    } catch {

        data = null;

    }


    /* --------------------------------------------------------
       ERROR RESPONSE
    -------------------------------------------------------- */

    if (!response.ok) {

        const error =
            new Error(

                data?.message ||

                `Request failed with status ${response.status}.`

            );


        error.status =
            response.status;


        error.code =
            data?.code ||
            "REQUEST_FAILED";


        error.data =
            data;


        throw error;

    }


    /* --------------------------------------------------------
       SUCCESS
    -------------------------------------------------------- */

    return data;

}


/* ============================================================
   CUSTOMER API
   ============================================================ */

const customerAPI = Object.freeze({

    /*
     * POST /api/customers/register
     */

    register(data) {

        return request(
            "/customers/register",
            {
                method: "POST",
                body: data
            }
        );

    },


    /*
     * POST /api/customers/login
     */

    login(data) {

        return request(
            "/customers/login",
            {
                method: "POST",
                body: data
            }
        );

    },


    /*
     * POST /api/customers/logout
     *
     * This endpoint will be used if your customerAuthRoute
     * implements logout.
     */

    logout() {

        return request(
            "/customers/logout",
            {
                method: "POST"
            }
        );

    },


    /*
     * GET /api/customers/me
     *
     * Used to retrieve the currently authenticated customer.
     */

    me() {

        return request(
            "/customers/me"
        );

    },


    /*
     * POST /api/customers/forgot-password
     */

    forgotPassword(email) {

        return request(
            "/customers/forgot-password",
            {
                method: "POST",
                body: {
                    email
                }
            }
        );

    },


    /*
     * POST /api/customers/reset-password
     */

    resetPassword(
        token,
        password
    ) {

        return request(
            "/customers/reset-password",
            {
                method: "POST",
                body: {
                    token,
                    password
                }
            }
        );

    },


    /*
     * POST /api/customers/resend-verification
     */

    resendVerification(email) {

        return request(
            "/customers/resend-verification",
            {
                method: "POST",
                body: {
                    email
                }
            }
        );

    },


    /*
     * GET /api/customers/qr
     */

    getQR() {

        return request(
            "/customers/qr"
        );

    }

});


/* ============================================================
   PRODUCT API
   ============================================================ */

const productAPI = Object.freeze({

    /*
     * GET /api/products
     */

    list() {

        return request(
            "/products"
        );

    },


    /*
     * GET /api/products/:id
     */

    get(id) {

        if (!id) {

            throw new Error(
                "Product ID is required."
            );

        }

        return request(
            `/products/${encodeURIComponent(id)}`
        );

    }

});


/* ============================================================
   ORDER API
   ============================================================ */

const orderAPI = Object.freeze({

    /*
     * GET customer orders
     *
     * The exact backend route will be aligned with the
     * existing customer.routes.js file.
     */

    list() {

        return request(
            "/customers/orders"
        );

    },


    /*
     * GET one order
     */

    get(orderId) {

        if (!orderId) {

            throw new Error(
                "Order ID is required."
            );

        }

        return request(
            `/customers/orders/${encodeURIComponent(orderId)}`
        );

    },


    /*
     * CREATE ORDER
     */

    create(data) {

        return request(
            "/customers/orders",
            {
                method: "POST",
                body: data
            }
        );

    }

});


/* ============================================================
   PAYMENT API
   ============================================================ */

const paymentAPI = Object.freeze({

    /*
     * POST /api/payments/initialize
     */

    initialize(data) {

        return request(
            "/payments/initialize",
            {
                method: "POST",
                body: data
            }
        );

    },


    /*
     * Payment verification
     */

    verify(reference) {

        if (!reference) {

            throw new Error(
                "Payment reference is required."
            );

        }

        return request(
            `/payments/verify/${encodeURIComponent(reference)}`
        );

    }

});


/* ============================================================
   CUSTOMER DELIVERY API
   ============================================================ */

const customerDeliveryAPI = Object.freeze({

    /*
     * GET /api/customer-deliveries
     */

    list() {

        return request(
            "/customer-deliveries"
        );

    },


    /*
     * GET /api/customer-deliveries/order/:orderId
     */

    getByOrder(orderId) {

        if (!orderId) {

            throw new Error(
                "Order ID is required."
            );

        }

        return request(
            `/customer-deliveries/order/${encodeURIComponent(orderId)}`
        );

    }

});


/* ============================================================
   RIDER API
   ============================================================ */

const riderAPI = Object.freeze({

    /*
     * POST /api/riders/login
     */

    login(data) {

        return request(
            "/riders/login",
            {
                method: "POST",
                body: data
            }
        );

    },


    /*
     * GET /api/riders/status
     */

    status() {

        return request(
            "/riders/status"
        );

    }

});


/* ============================================================
   RIDER DELIVERY API
   ============================================================ */

const riderDeliveryAPI = Object.freeze({

    /*
     * GET /api/rider-deliveries
     */

    list() {

        return request(
            "/rider-deliveries"
        );

    },


    /*
     * GET /api/rider-deliveries/:assignmentId
     */

    get(assignmentId) {

        if (!assignmentId) {

            throw new Error(
                "Assignment ID is required."
            );

        }

        return request(
            `/rider-deliveries/${encodeURIComponent(assignmentId)}`
        );

    },


    /*
     * POST /api/rider-deliveries/:assignmentId/status
     */

    updateStatus(
        assignmentId,
        status
    ) {

        if (!assignmentId) {

            throw new Error(
                "Assignment ID is required."
            );

        }


        return request(

            `/rider-deliveries/${encodeURIComponent(assignmentId)}/status`,

            {
                method: "POST",

                body: {
                    status
                }

            }

        );

    }

});


/* ============================================================
   ADMIN API
   ============================================================ */

const adminAPI = Object.freeze({

    /*
     * POST /api/admin/login
     */

    login(data) {

        return request(
            "/admin/login",
            {
                method: "POST",
                body: data
            }
        );

    }

});


/* ============================================================
   HEALTH API
   ============================================================ */

const healthAPI = Object.freeze({

    /*
     * GET /health
     *
     * Notice this is NOT under /api.
     */

    check() {

        const base =
            API_BASE_URL.replace(
                /\/api$/,
                ""
            );


        return fetch(
            `${base}/health`
        )
        .then(async response => {

            const data =
                await response.json();

            if (!response.ok) {

                throw new Error(
                    data?.message ||
                    "Food Express API is unhealthy."
                );

            }

            return data;

        });

    }

});


/* ============================================================
   PUBLIC API OBJECT
   ============================================================ */

const API = Object.freeze({

    request,

    customers:
        customerAPI,

    products:
        productAPI,

    orders:
        orderAPI,

    payments:
        paymentAPI,

    customerDeliveries:
        customerDeliveryAPI,

    riders:
        riderAPI,

    riderDeliveries:
        riderDeliveryAPI,

    admin:
        adminAPI,

    health:
        healthAPI

});


/* ============================================================
   DEBUG
   ============================================================ */

console.log(
    "[Food Express] API client initialized."
);

console.log(
    "[Food Express] API Base URL:",
    API_BASE_URL
);
        }

    });

})();