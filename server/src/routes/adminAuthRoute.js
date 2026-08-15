'use strict';

const express = require('express');
const supabase = require('../config/supabase');

const {
    requireAdmin
} = require('../middleware/auth.middleware');

const router = express.Router();


// ============================================================
// FOOD EXPRESS / PLIDAS
// ADMIN AUTHENTICATION ROUTES
// ============================================================
//
// POST /api/admin/login
// GET  /api/admin/me
//
// SECURITY:
// - Checks fe_profiles
// - Requires role = admin
// - Requires status = active
// - Authenticates through Supabase Auth
// - Confirms Auth user ID matches profile ID
// - Requires confirmed email
// - Returns Supabase access token
// - Protected /me endpoint verifies the admin session
//
// ============================================================



// ============================================================
// POST /api/admin/login
// ADMIN LOGIN
// ============================================================

router.post('/login', async (req, res) => {

    try {

        // ====================================================
        // GET LOGIN DATA
        // ====================================================

        const {
            email,
            password
        } = req.body || {};


        // ====================================================
        // VALIDATION
        // ====================================================

        if (!email || !password) {

            return res.status(400).json({

                success: false,

                code: 'VALIDATION_ERROR',

                message:
                    'Email and password are required.'

            });

        }


        // ====================================================
        // CLEAN INPUT
        // ====================================================

        const cleanEmail =
            String(email)
                .trim()
                .toLowerCase();

        const cleanPassword =
            String(password);


        // ====================================================
        // VALIDATE EMAIL
        // ====================================================

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


        if (!cleanEmail) {

            return res.status(400).json({

                success: false,

                code: 'INVALID_EMAIL',

                message:
                    'Email cannot be empty.'

            });

        }


        if (!emailRegex.test(cleanEmail)) {

            return res.status(400).json({

                success: false,

                code: 'INVALID_EMAIL',

                message:
                    'Please provide a valid email address.'

            });

        }


        // ====================================================
        // VALIDATE PASSWORD
        // ====================================================

        if (!cleanPassword) {

            return res.status(400).json({

                success: false,

                code: 'INVALID_PASSWORD',

                message:
                    'Password cannot be empty.'

            });

        }


        // ====================================================
        // FIND ADMIN PROFILE
        // ====================================================
        //
        // The account MUST:
        //
        // role = admin
        //
        // This prevents customer/rider profiles from using
        // the administrator login endpoint.
        //
        // ====================================================

        const {
            data: admin,
            error: adminError
        } = await supabase

            .from('fe_profiles')

            .select(`
                id,
                full_name,
                email,
                phone,
                address,
                role,
                status,
                created_at,
                updated_at
            `)

            .eq(
                'email',
                cleanEmail
            )

            .eq(
                'role',
                'admin'
            )

            .maybeSingle();


        // ====================================================
        // DATABASE ERROR
        // ====================================================

        if (adminError) {

            console.error(
                'Admin profile lookup error:',
                adminError
            );

            return res.status(500).json({

                success: false,

                code: 'ADMIN_LOOKUP_FAILED',

                message:
                    'Unable to find administrator account.'

            });

        }


        // ====================================================
        // ADMIN DOES NOT EXIST
        // ====================================================

        if (!admin) {

            return res.status(401).json({

                success: false,

                code: 'INVALID_ADMIN_LOGIN',

                message:
                    'Invalid administrator credentials.'

            });

        }


        // ====================================================
        // VERIFY ADMIN ROLE
        // ====================================================

        if (
            admin.role !== 'admin'
        ) {

            return res.status(403).json({

                success: false,

                code: 'ADMIN_ROLE_REQUIRED',

                message:
                    'Administrator privileges are required.'

            });

        }


        // ====================================================
        // CHECK ACCOUNT STATUS
        // ====================================================

        if (
            admin.status !== 'active'
        ) {

            return res.status(403).json({

                success: false,

                code: 'ADMIN_ACCOUNT_INACTIVE',

                message:
                    'Administrator account is not active.'

            });

        }


        // ====================================================
        // SUPABASE AUTHENTICATION
        // ====================================================

        const {
            data: authData,
            error: authError
        } = await supabase.auth.signInWithPassword({

            email:
                cleanEmail,

            password:
                cleanPassword

        });


        // ====================================================
        // AUTHENTICATION FAILED
        // ====================================================

        if (
            authError ||
            !authData ||
            !authData.user
        ) {

            console.error(
                'Admin authentication failed:',
                authError
            );

            // ------------------------------------------------
            // Handle unconfirmed email separately
            // ------------------------------------------------

            if (
                authError?.code ===
                'email_not_confirmed'
            ) {

                return res.status(403).json({

                    success: false,

                    code: 'EMAIL_NOT_VERIFIED',

                    message:
                        'Please verify the administrator email address before logging in.'

                });

            }


            return res.status(401).json({

                success: false,

                code: 'INVALID_ADMIN_LOGIN',

                message:
                    'Invalid administrator credentials.'

            });

        }


        // ====================================================
        // GET AUTHENTICATED USER
        // ====================================================

        const authUser =
            authData.user;


        // ====================================================
        // VERIFY AUTH USER ID MATCHES PROFILE ID
        // ====================================================
        //
        // VERY IMPORTANT:
        //
        // The Supabase Auth UUID must be identical to
        // fe_profiles.id.
        //
        // ====================================================

        if (
            authUser.id !== admin.id
        ) {

            console.error(
                'Admin Auth/Profile ID mismatch:',
                {
                    authUserId:
                        authUser.id,

                    profileId:
                        admin.id
                }
            );

            return res.status(403).json({

                success: false,

                code: 'ADMIN_ID_MISMATCH',

                message:
                    'Administrator authentication failed.'

            });

        }


        // ====================================================
        // VERIFY EMAIL CONFIRMATION
        // ====================================================

        if (
            !authUser.email_confirmed_at
        ) {

            return res.status(403).json({

                success: false,

                code: 'EMAIL_NOT_VERIFIED',

                message:
                    'Please verify the administrator email address before logging in.'

            });

        }


        // ====================================================
        // VERIFY AUTH EMAIL MATCHES PROFILE EMAIL
        // ====================================================

        if (
            !authUser.email ||
            !admin.email ||
            authUser.email.toLowerCase() !==
            admin.email.toLowerCase()
        ) {

            console.error(
                'Admin Auth/Profile email mismatch:',
                {
                    authEmail:
                        authUser.email,

                    profileEmail:
                        admin.email
                }
            );

            return res.status(403).json({

                success: false,

                code: 'ADMIN_EMAIL_MISMATCH',

                message:
                    'Administrator authentication failed.'

            });

        }


        // ====================================================
        // FINAL ROLE CHECK
        // ====================================================
        //
        // This is deliberately repeated after authentication.
        //
        // The authenticated account must still belong to an
        // active admin profile.
        //
        // ====================================================

        if (
            admin.role !== 'admin' ||
            admin.status !== 'active'
        ) {

            return res.status(403).json({

                success: false,

                code: 'ADMIN_ACCESS_DENIED',

                message:
                    'Administrator access is denied.'

            });

        }


        // ====================================================
        // LOGIN SUCCESS
        // ====================================================

        console.log(
            'Admin login successful:',
            admin.email
        );


        // ====================================================
        // RETURN SUCCESS RESPONSE
        // ====================================================

        return res.status(200).json({

            success: true,

            code:
                'ADMIN_LOGIN_SUCCESS',

            message:
                'Administrator login successful.',


            // ================================================
            // ADMIN PROFILE
            // ================================================

            admin: {

                id:
                    admin.id,

                full_name:
                    admin.full_name,

                email:
                    admin.email,

                phone:
                    admin.phone,

                address:
                    admin.address,

                role:
                    admin.role,

                status:
                    admin.status

            },


            // ================================================
            // SUPABASE SESSION
            // ================================================

            session: {

                access_token:
                    authData.session?.access_token ||
                    null,

                refresh_token:
                    authData.session?.refresh_token ||
                    null,

                expires_at:
                    authData.session?.expires_at ||
                    null,

                expires_in:
                    authData.session?.expires_in ||
                    null,

                token_type:
                    authData.session?.token_type ||
                    'bearer'

            }

        });


    } catch (error) {

        // ====================================================
        // UNEXPECTED ERROR
        // ====================================================

        console.error(
            'Unexpected admin login error:',
            error
        );


        return res.status(500).json({

            success: false,

            code:
                'INTERNAL_SERVER_ERROR',

            message:
                'An unexpected error occurred.'

        });

    }

});



// ============================================================
// GET /api/admin/me
// PROTECTED ADMIN SESSION VERIFICATION
// ============================================================
//
// This endpoint is used by the frontend to determine whether
// the currently stored access token belongs to an active admin.
//
// The request MUST contain:
//
// Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
//
// The requireAdmin middleware verifies:
//
// 1. Access token exists
// 2. Token is valid
// 3. Supabase Auth user exists
// 4. fe_profiles record exists
// 5. Profile is active
// 6. Profile role is admin
// 7. Auth email matches profile email
//
// ============================================================

router.get(
    '/me',
    requireAdmin,
    async (req, res) => {

        try {

            // =================================================
            // req.user IS CREATED BY requireAdmin
            // =================================================

            const user =
                req.user;


            // =================================================
            // EXTRA SAFETY CHECK
            // =================================================

            if (
                !user ||
                !user.profile
            ) {

                return res.status(403).json({

                    success: false,

                    code:
                        'ADMIN_SESSION_INVALID',

                    message:
                        'Administrator session could not be verified.'

                });

            }


            // =================================================
            // EXTRA ROLE CHECK
            // =================================================

            if (
                user.role !== 'admin'
            ) {

                return res.status(403).json({

                    success: false,

                    code:
                        'ADMIN_ACCESS_REQUIRED',

                    message:
                        'Administrator access is required.'

                });

            }


            // =================================================
            // EXTRA STATUS CHECK
            // =================================================

            if (
                user.status !== 'active'
            ) {

                return res.status(403).json({

                    success: false,

                    code:
                        'ADMIN_ACCOUNT_INACTIVE',

                    message:
                        'Administrator account is not active.'

                });

            }


            // =================================================
            // SUCCESS
            // =================================================

            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_AUTHENTICATED',

                message:
                    'Administrator authentication verified.',


                // =============================================
                // ADMIN INFORMATION
                // =============================================

                admin: {

                    id:
                        user.id,

                    full_name:
                        user.profile.full_name,

                    email:
                        user.email,

                    phone:
                        user.profile.phone,

                    address:
                        user.profile.address,

                    role:
                        user.role,

                    status:
                        user.status,

                    created_at:
                        user.profile.created_at,

                    updated_at:
                        user.profile.updated_at

                }

            });

        } catch (error) {

            console.error(
                'Admin session verification error:',
                error
            );


            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_SESSION_CHECK_FAILED',

                message:
                    'Unable to verify administrator session.'

            });

        }

    }
);



// ============================================================
// EXPORT ROUTER
// ============================================================

module.exports = router;