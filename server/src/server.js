'use strict';

/**
 * ============================================================
 * FOOD EXPRESS
 * MAIN API SERVER
 * ============================================================
 *
 * FILE:
 *     src/server.js
 *
 * PURPOSE:
 *     This is the main entry point for the Food Express
 *     backend server.
 *
 * RESPONSIBILITIES:
 *     1. Load environment variables.
 *     2. Load the Express application.
 *     3. Start the HTTP server.
 *     4. Display server startup information.
 *     5. Handle server errors.
 *     6. Handle graceful shutdown.
 *     7. Handle uncaught exceptions.
 *     8. Handle unhandled promise rejections.
 *
 * IMPORTANT:
 *     Do not place application routes in this file.
 *
 *     Routes, middleware, CORS, security and API configuration
 *     belong inside:
 *
 *         src/app.js
 *
 * ============================================================
 */


/* ============================================================
   1. LOAD ENVIRONMENT VARIABLES
   ============================================================ */

/**
 * dotenv loads variables from:
 *
 *     server/.env
 *
 * Examples:
 *
 *     PORT=5000
 *     NODE_ENV=development
 *     SUPABASE_URL=...
 *     SUPABASE_SERVICE_ROLE_KEY=...
 *     PAYSTACK_SECRET_KEY=...
 *     RESEND_API_KEY=...
 *
 * This MUST happen before importing the Express application
 * because route files may read environment variables during
 * initialization.
 */
require('dotenv').config();


/* ============================================================
   2. IMPORT EXPRESS APPLICATION
   ============================================================ */

/**
 * app.js contains the complete Express application:
 *
 *     - Helmet
 *     - CORS
 *     - body parsing
 *     - rate limiting
 *     - customer routes
 *     - payment routes
 *     - product routes
 *     - QR routes
 *     - rider routes
 *     - admin routes
 *     - Supabase routes
 *     - Resend routes
 *     - 404 handling
 *     - central error handling
 */
const app = require('./app');


/* ============================================================
   3. SERVER CONFIGURATION
   ============================================================ */

/**
 * PORT
 *
 * Render and other hosting platforms normally provide PORT
 * automatically through the environment.
 *
 * During local development:
 *
 *     PORT=5000
 *
 * will normally be used.
 */
const PORT =
    Number(process.env.PORT) || 5000;


/**
 * HOST
 *
 * 0.0.0.0 allows the server to accept connections from
 * outside localhost when deployed.
 *
 * This is important for Render and similar platforms.
 */
const HOST =
    process.env.HOST || '0.0.0.0';


/* ============================================================
   4. START HTTP SERVER
   ============================================================ */

/**
 * Start the Food Express API server.
 */
const server = app.listen(
    PORT,
    HOST,
    () => {

        console.log('');
        console.log('==============================================');
        console.log('        FOOD EXPRESS API SERVER               ');
        console.log('==============================================');

        console.log(
            `Environment: ${process.env.NODE_ENV || 'development'}`
        );

        console.log(
            `Host:        ${HOST}`
        );

        console.log(
            `Port:        ${PORT}`
        );

        console.log(
            `Health:      http://localhost:${PORT}/health`
        );

        console.log(
            `API Root:    http://localhost:${PORT}/api`
        );

        console.log('==============================================');
        console.log(
            'Food Express API server is running successfully.'
        );
        console.log('==============================================');
        console.log('');

    }
);


/* ============================================================
   5. SERVER ERROR HANDLER
   ============================================================ */

/**
 * Handles errors emitted by the HTTP server itself.
 *
 * The most common development problem here is:
 *
 *     EADDRINUSE
 *
 * which means another process is already using the configured
 * port.
 */
server.on(
    'error',
    (error) => {

        console.error('');
        console.error('==============================================');
        console.error('       FOOD EXPRESS SERVER ERROR               ');
        console.error('==============================================');

        console.error(
            'Error:',
            error
        );


        /* ----------------------------------------------------
           PORT ALREADY IN USE
        ---------------------------------------------------- */

        if (error.code === 'EADDRINUSE') {

            console.error('');

            console.error(
                `Port ${PORT} is already in use.`
            );

            console.error(
                'Another Food Express server may already be running.'
            );

            console.error('');

            console.error(
                `Use: netstat -ano | findstr :${PORT}`
            );

            console.error(
                'Then stop the process with:'
            );

            console.error(
                'taskkill /PID <PID> /F'
            );

            console.error('');

            process.exit(1);
        }


        /* ----------------------------------------------------
           OTHER SERVER ERRORS
        ---------------------------------------------------- */

        process.exit(1);

    }
);


/* ============================================================
   6. SHUTDOWN STATE
   ============================================================ */

/**
 * Prevents multiple shutdown handlers from running
 * simultaneously.
 */
let shuttingDown = false;


/* ============================================================
   7. GRACEFUL SHUTDOWN FUNCTION
   ============================================================ */

/**
 * Gracefully shuts down the Food Express API.
 *
 * This gives existing requests time to finish before the
 * Node.js process exits.
 *
 * @param {string} signal
 *     The signal that caused the shutdown.
 */
function shutdown(signal) {

    /* --------------------------------------------------------
       Prevent duplicate shutdown execution
    -------------------------------------------------------- */

    if (shuttingDown) {
        return;
    }

    shuttingDown = true;


    console.log('');
    console.log('==============================================');

    console.log(
        `${signal} received.`
    );

    console.log(
        'Shutting down Food Express API...'
    );

    console.log('==============================================');


    /* --------------------------------------------------------
       Stop accepting new HTTP connections
    -------------------------------------------------------- */

    server.close(
        (error) => {

            if (error) {

                console.error(
                    'Error while closing HTTP server:',
                    error
                );

                process.exit(1);
            }


            console.log(
                'Food Express API server closed successfully.'
            );

            process.exit(0);

        }
    );


    /* --------------------------------------------------------
       Force shutdown after 10 seconds
    -------------------------------------------------------- */

    setTimeout(
        () => {

            console.error(
                'Forced shutdown after 10 seconds.'
            );

            process.exit(1);

        },
        10000
    ).unref();

}


/* ============================================================
   8. SIGINT
   ============================================================ */

/**
 * SIGINT is normally generated when you press:
 *
 *     CTRL + C
 *
 * in the terminal.
 */
process.on(
    'SIGINT',
    () => shutdown('SIGINT')
);


/* ============================================================
   9. SIGTERM
   ============================================================ */

/**
 * SIGTERM is commonly sent by hosting platforms such as
 * Render when the service is being restarted or stopped.
 */
process.on(
    'SIGTERM',
    () => shutdown('SIGTERM')
);


/* ============================================================
   10. UNHANDLED PROMISE REJECTION
   ============================================================ */

/**
 * An unhandled promise rejection means an asynchronous
 * operation failed without being properly caught.
 *
 * We log the error and initiate a graceful shutdown.
 *
 * This is safer for a production API than leaving the process
 * running in an unknown state.
 */
process.on(
    'unhandledRejection',
    (reason) => {

        console.error('');
        console.error(
            '=============================================='
        );

        console.error(
            'UNHANDLED PROMISE REJECTION'
        );

        console.error(
            '=============================================='
        );

        console.error(
            reason
        );

        shutdown('UNHANDLED_REJECTION');

    }
);


/* ============================================================
   11. UNCAUGHT EXCEPTION
   ============================================================ */

/**
 * An uncaught exception can leave the Node.js process in an
 * unreliable state.
 *
 * Therefore we log it and shut the server down gracefully.
 */
process.on(
    'uncaughtException',
    (error) => {

        console.error('');
        console.error(
            '=============================================='
        );

        console.error(
            'UNCAUGHT EXCEPTION'
        );

        console.error(
            '=============================================='
        );

        console.error(
            error
        );

        shutdown('UNCAUGHT_EXCEPTION');

    }
);


/* ============================================================
   12. EXPORT SERVER
   ============================================================ */

/**
 * Exporting the server is useful for:
 *
 *     - automated testing
 *     - integration testing
 *     - future server tooling
 */
module.exports = server;
