'use strict';

/*
============================================================
FOOD EXPRESS / PLIDAS
MAIN EXPRESS APPLICATION
============================================================

This file is the central Express application for the
Food Express backend.

IMPORTANT:

This file:

1. Configures Express.
2. Configures security middleware.
3. Configures CORS.
4. Parses incoming requests.
5. Applies API rate limiting.
6. Mounts customer routes.
7. Mounts payment routes.
8. Mounts product routes.
9. Mounts customer QR routes.
10. Mounts customer delivery routes.
11. Mounts rider authentication routes.
12. Mounts rider general routes.
13. Mounts rider delivery routes.
14. Mounts admin routes.
15. Mounts admin authentication routes.
16. Mounts Supabase utility routes.
17. Mounts Resend/email routes.
18. Provides health-check endpoints.
19. Provides a central 404 handler.
20. Provides a central error handler.

IMPORTANT SECURITY RULE:

The Supabase SERVICE ROLE KEY must NEVER be exposed
to frontend JavaScript.

It belongs only in the backend .env file.

============================================================
*/


// ============================================================
// EXPRESS AND SECURITY DEPENDENCIES
// ============================================================

const express = require('express');

const cors = require('cors');

const helmet = require('helmet');

const rateLimit = require('express-rate-limit');


// ============================================================
// ROUTE IMPORTS
// ============================================================


// ------------------------------------------------------------
// GENERAL / SERVICE ROUTES
// ------------------------------------------------------------

const supabaseRoutes =
    require('./routes/supabase.routes');

const resendRoutes =
    require('./routes/resend.routes');

const healthRoutes =
    require('./routes/health.routes');


// ============================================================
// CUSTOMER ROUTES
// ============================================================


// ------------------------------------------------------------
// Customer registration/general routes
// ------------------------------------------------------------

const customerRoutes =
    require('./routes/customer.routes');


// ------------------------------------------------------------
// Customer authentication
//
// POST /api/customers/login
// POST /api/customers/forgot-password
// POST /api/customers/reset-password
// POST /api/customers/resend-verification
// ------------------------------------------------------------

const customerAuthRoutes =
    require('./routes/customerAuthRoute');


// ------------------------------------------------------------
// Customer QR routes
// ------------------------------------------------------------

const customerQrRoutes =
    require('./routes/customer-qr.routes');


// ------------------------------------------------------------
// Customer delivery tracking
// ------------------------------------------------------------

const customerDeliveryRoutes =
    require('./routes/customer-delivery.routes');


// ------------------------------------------------------------
// Product routes
//
// Used for Food Express products/food menu.
// ------------------------------------------------------------

const productRoutes =
    require('./routes/product.routes');


// ------------------------------------------------------------
// Payment routes
//
// Includes payment initialization, verification and
// Paystack-related functionality.
// ------------------------------------------------------------

const paymentRoutes =
    require('./routes/payment.routes');


// ============================================================
// RIDER ROUTES
// ============================================================


// ------------------------------------------------------------
// Rider general routes
//
// Example:
//
// GET /api/riders/status
//
// This router handles general rider-related operations.
// ------------------------------------------------------------

const riderRoutes =
    require('./routes/rider.routes');


// ------------------------------------------------------------
// Rider authentication routes
//
// POST /api/riders/register
// POST /api/riders/login
//
// This router handles rider account creation and login.
// ------------------------------------------------------------

const riderAuthRoutes =
    require('./routes/riderAuthRoute');


// ------------------------------------------------------------
// Rider delivery management
//
// Examples:
//
// GET  /api/rider-deliveries
// GET  /api/rider-deliveries/:assignmentId
// POST /api/rider-deliveries/:assignmentId/status
//
// This router will be used by the rider dashboard.
// ------------------------------------------------------------

const riderDeliveryRoutes =
    require('./routes/rider-delivery.routes');


// ============================================================
// ADMIN ROUTES
// ============================================================


// ------------------------------------------------------------
// Admin management/general routes
//
// Examples:
//
// GET /api/admin/dashboard
// GET /api/admin/orders
// GET /api/admin/customers
// GET /api/admin/riders
//
// This is where the administrator's management operations
// are handled.
// ------------------------------------------------------------

const adminRoutes =
    require('./routes/admin.routes');


// ------------------------------------------------------------
// Admin authentication
//
// POST /api/admin/login
// ------------------------------------------------------------

const adminAuthRoutes =
    require('./routes/adminAuthRoute');


// ============================================================
// CREATE EXPRESS APPLICATION
// ============================================================

const app = express();


// ============================================================
// BASIC SECURITY
// ============================================================

// Prevent Express from exposing:
//
// X-Powered-By: Express
//
// This provides a small additional security improvement.

app.disable('x-powered-by');


// ============================================================
// HELMET
// ============================================================
//
// Helmet adds several HTTP security headers.
//
// We intentionally disable Helmet's Content Security Policy
// here because the Food Express frontend currently uses
// frontend JavaScript/resources that may otherwise be blocked.
//
// CSP can be introduced later once the frontend architecture
// is finalized.
// ============================================================

app.use(
    helmet({
        contentSecurityPolicy: false
    })
);


// ============================================================
// CORS CONFIGURATION
// ============================================================
//
// Allowed local frontend addresses:
//
// http://localhost:3000
// http://127.0.0.1:3000
//
// http://localhost:5500
// http://127.0.0.1:5500
//
// http://localhost:5501
// http://127.0.0.1:5501
//
// Production frontend:
//
// FRONTEND_URL=https://your-frontend-domain.com
//
// ============================================================

const configuredFrontendUrl =
    String(
        process.env.FRONTEND_URL || ''
    )
        .trim()
        .replace(/\/+$/, '');


const allowedOrigins = new Set([

    // --------------------------------------------------------
    // Port 3000
    // --------------------------------------------------------

    'http://localhost:3000',

    'http://127.0.0.1:3000',


    // --------------------------------------------------------
    // Port 5500
    // --------------------------------------------------------

    'http://localhost:5500',

    'http://127.0.0.1:5500',


    // --------------------------------------------------------
    // Port 5501
    // --------------------------------------------------------

    'http://localhost:5501',

    'http://127.0.0.1:5501'

]);


if (configuredFrontendUrl) {

    allowedOrigins.add(
        configuredFrontendUrl
    );

}


// ------------------------------------------------------------
// CORS middleware
// ------------------------------------------------------------

app.use(
    cors({

        origin: (origin, callback) => {

            // ------------------------------------------------
            // Requests without an Origin
            // ------------------------------------------------
            //
            // Useful for:
            //
            // PowerShell
            // Postman
            // curl
            // server-to-server requests
            //
            // ------------------------------------------------

            if (!origin) {

                return callback(
                    null,
                    true
                );

            }


            // ------------------------------------------------
            // Check allowed frontend
            // ------------------------------------------------

            if (
                allowedOrigins.has(origin)
            ) {

                return callback(
                    null,
                    true
                );

            }


            // ------------------------------------------------
            // Reject unknown origin
            // ------------------------------------------------

            console.warn(
                'CORS request blocked:',
                origin
            );


            return callback(
                new Error(
                    'Origin is not allowed by Food Express CORS policy.'
                )
            );

        },


        // ----------------------------------------------------
        // Allowed HTTP methods
        // ----------------------------------------------------

        methods: [

            'GET',
            'POST',
            'PATCH',
            'PUT',
            'DELETE',
            'OPTIONS'

        ],


        // ----------------------------------------------------
        // Allowed headers
        // ----------------------------------------------------

        allowedHeaders: [

            'Content-Type',
            'Authorization'

        ],


        // ----------------------------------------------------
        // Allow cookies/credentials where applicable
        // ----------------------------------------------------

        credentials: true,


        // ----------------------------------------------------
        // OPTIONS response
        // ----------------------------------------------------

        optionsSuccessStatus: 204

    })
);


// ============================================================
// REQUEST BODY PARSING
// ============================================================
//
// IMPORTANT:
//
// The Paystack webhook needs the original RAW request body.
//
// Therefore the Paystack webhook parser is mounted BEFORE
// express.json().
// ============================================================


// ------------------------------------------------------------
// PAYSTACK WEBHOOK RAW BODY
// ------------------------------------------------------------

app.use(
    '/api/payments/webhook',
    express.raw({

        type: 'application/json',

        limit: '100kb'

    })
);


// ------------------------------------------------------------
// NORMAL JSON REQUESTS
// ------------------------------------------------------------

app.use(
    express.json({

        limit: '100kb'

    })
);


// ------------------------------------------------------------
// URL-encoded requests
// ------------------------------------------------------------

app.use(
    express.urlencoded({

        extended: false,

        limit: '100kb'

    })
);


// ============================================================
// GLOBAL API RATE LIMITER
// ============================================================
//
// Applies to all:
//
// /api/...
//
// Maximum:
//
// 300 requests per 15 minutes per client/IP.
//
// Individual sensitive routes can have stricter limits later.
// ============================================================

const globalRateLimiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        max:
            300,

        standardHeaders:
            'draft-8',

        legacyHeaders:
            false,

        message: {

            success:
                false,

            message:
                'Too many requests. Please try again later.',

            code:
                'RATE_LIMIT_EXCEEDED'

        }

    });


app.use(
    '/api',
    globalRateLimiter
);


// ============================================================
// HEALTH ROUTES
// ============================================================
//
// GET /api/health
//
// Used to verify that the Food Express backend is running.
// ============================================================

app.use(
    '/api/health',
    healthRoutes
);


// ============================================================
// CUSTOMER ROUTES
// ============================================================


// ------------------------------------------------------------
// CUSTOMER REGISTRATION / GENERAL
//
// POST /api/customers/register
// ------------------------------------------------------------

app.use(
    '/api/customers',
    customerRoutes
);


// ------------------------------------------------------------
// CUSTOMER AUTHENTICATION
//
// POST /api/customers/login
// POST /api/customers/forgot-password
// POST /api/customers/reset-password
// POST /api/customers/resend-verification
// ------------------------------------------------------------

app.use(
    '/api/customers',
    customerAuthRoutes
);


// ------------------------------------------------------------
// CUSTOMER QR
//
// GET /api/customers/qr
//
// Used for the customer's permanent QR code.
// ------------------------------------------------------------

app.use(
    '/api/customers',
    customerQrRoutes
);


// ============================================================
// PRODUCT / RESTAURANT MANAGEMENT ROUTES
// ============================================================
//
// The product router is connected to the Food Express
// product/category database architecture.
//
// Products are stored in:
//
// fe_products
//
// Categories are stored in:
//
// fe_categories
//
// This route is therefore important for restaurant/menu
// management.
// ============================================================

app.use(
    '/api/products',
    productRoutes
);


// ============================================================
// PAYMENT ROUTES
// ============================================================
//
// Examples:
//
// POST /api/payments/initialize
// GET  /api/payments/verify/:reference
// POST /api/payments/webhook
//
// Exact endpoints are defined inside payment.routes.js.
// ============================================================

app.use(
    '/api/payments',
    paymentRoutes
);


// ============================================================
// CUSTOMER DELIVERY TRACKING
// ============================================================
//
// Customer-side delivery tracking.
//
// Examples:
//
// GET /api/customer-deliveries
// GET /api/customer-deliveries/order/:orderId
//
// ============================================================

app.use(
    '/api/customer-deliveries',
    customerDeliveryRoutes
);


// ============================================================
// RIDER GENERAL ROUTES
// ============================================================
//
// IMPORTANT:
//
// This is the first rider router.
//
// Base URL:
//
// /api/riders
//
// Therefore:
//
// rider.routes.js
//
//     router.get('/status', ...)
//
// becomes:
//
// GET /api/riders/status
//
// ============================================================

app.use(
    '/api/riders',
    riderRoutes
);


// ============================================================
// RIDER AUTHENTICATION ROUTES
// ============================================================
//
// This is the second rider router.
//
// Base URL:
//
// /api/riders
//
// Therefore:
//
// riderAuthRoute.js
//
//     router.post('/register', ...)
//
// becomes:
//
// POST /api/riders/register
//
// And:
//
//     router.post('/login', ...)
//
// becomes:
//
// POST /api/riders/login
//
// This is intentional.
//
// Express allows multiple routers to use the same base path.
// ============================================================

app.use(
    '/api/riders',
    riderAuthRoutes
);


// ============================================================
// RIDER DELIVERY MANAGEMENT
// ============================================================
//
// Base URL:
//
// /api/rider-deliveries
//
// This router will power the Rider Dashboard.
//
// It will eventually allow the rider to:
//
// 1. See assigned deliveries.
// 2. See customer information.
// 3. See delivery address.
// 4. See order information.
// 5. Accept an assignment.
// 6. Mark food as picked up.
// 7. Mark delivery as out for delivery.
// 8. Complete delivery.
// 9. Process customer QR delivery confirmation.
//
// ============================================================

app.use(
    '/api/rider-deliveries',
    riderDeliveryRoutes
);


// ============================================================
// ADMIN ROUTES
// ============================================================
//
// Base URL:
//
// /api/admin
//
// Examples:
//
// GET /api/admin/dashboard
// GET /api/admin/orders
// GET /api/admin/customers
// GET /api/admin/riders
//
// The admin router contains the administrator's protected
// management functionality.
// ============================================================

app.use(
    '/api/admin',
    adminRoutes
);


// ============================================================
// ADMIN AUTHENTICATION
// ============================================================
//
// POST /api/admin/login
//
// ============================================================

app.use(
    '/api/admin',
    adminAuthRoutes
);


// ============================================================
// SUPABASE UTILITY ROUTES
// ============================================================
//
// Base URL:
//
// /api/supabase
//
// ============================================================

app.use(
    '/api/supabase',
    supabaseRoutes
);


// ============================================================
// RESEND / EMAIL ROUTES
// ============================================================
//
// Base URL:
//
// /api/resend
//
// Used for email-related operations.
// ============================================================

app.use(
    '/api/resend',
    resendRoutes
);


// ============================================================
// ROOT HEALTH CHECK
// ============================================================
//
// GET /health
//
// This endpoint does NOT require /api.
//
// Example:
//
// http://localhost:5000/health
//
// ============================================================

app.get(
    '/health',
    (req, res) => {

        return res.status(200).json({

            success:
                true,

            service:
                'Food Express API',

            status:
                'healthy',

            timestamp:
                new Date().toISOString()

        });

    }
);


// ============================================================
// API ROOT
// ============================================================
//
// GET /api
//
// Simple API availability check.
// ============================================================

app.get(
    '/api',
    (req, res) => {

        return res.status(200).json({

            success:
                true,

            service:
                'Food Express API',

            version:
                '1.0.0'

        });

    }
);


// ============================================================
// GLOBAL 404 HANDLER
// ============================================================
//
// Any request that reaches this point was not handled by
// any registered route.
// ============================================================

app.use(
    (req, res) => {

        return res.status(404).json({

            success:
                false,

            message:
                'The requested resource was not found.',

            code:
                'ROUTE_NOT_FOUND'

        });

    }
);


// ============================================================
// CENTRAL ERROR HANDLER
// ============================================================
//
// Express recognizes this as an error handler because it
// contains four parameters:
//
// (err, req, res, next)
//
// ============================================================

app.use(
    (err, req, res, next) => {

        console.error(
            'Food Express API Error:',
            {

                message:
                    err.message,

                method:
                    req.method,

                path:
                    req.originalUrl

            }
        );


        // ----------------------------------------------------
        // If Express already started sending the response,
        // pass the error to the default Express handler.
        // ----------------------------------------------------

        if (res.headersSent) {

            return next(err);

        }


        // ----------------------------------------------------
        // Determine HTTP status
        // ----------------------------------------------------

        const statusCode =
            err.statusCode || 500;


        // ----------------------------------------------------
        // Return controlled API error
        // ----------------------------------------------------

        return res.status(
            statusCode
        ).json({

            success:
                false,

            message:
                statusCode < 500

                    ? err.message

                    : 'An internal server error occurred.',

            code:
                err.code ||
                'INTERNAL_SERVER_ERROR'

        });

    }
);


// ============================================================
// EXPORT EXPRESS APPLICATION
// ============================================================

module.exports = app;