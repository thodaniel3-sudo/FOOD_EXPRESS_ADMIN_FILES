'use strict';

const express = require('express');
const supabase = require('../config/supabase');

const router = express.Router();

/* ============================================================
   FOOD EXPRESS / PLIDAS
   ADMIN SESSION VERIFICATION
   ============================================================

   GET /api/admin/me

   Purpose:
   - Receive Supabase access token
   - Verify token with Supabase Auth
   - Confirm the authenticated user's UUID
   - Find matching profile in fe_profiles
   - Confirm role = admin
   - Confirm status = active
   - Return verified administrator profile
   ============================================================ */


/* ============================================================
   GET /api/admin/me
   ============================================================ */

router.get('/me', async (req, res) => {

    try {

        /* ====================================================
           GET AUTHORIZATION HEADER
           ==================================================== */

        const authorization =
            req.headers.authorization;


        if (!authorization) {

            return res.status(401).json({

                success: false,

                code: 'AUTHORIZATION_REQUIRED',

                message:
                    'Authorization token is required.'

            });

        }


        /* ====================================================
           CHECK BEARER FORMAT
           ==================================================== */

        if (
            !authorization
                .toLowerCase()
                .startsWith('bearer ')
        ) {

            return res.status(401).json({

                success: false,

                code: 'INVALID_AUTHORIZATION',

                message:
                    'Invalid authorization format.'

            });

        }


        /* ====================================================
           EXTRACT TOKEN
           ==================================================== */

        const accessToken =
            authorization
                .slice(7)
                .trim();


        if (!accessToken) {

            return res.status(401).json({

                success: false,

                code: 'TOKEN_REQUIRED',

                message:
                    'Access token is required.'

            });

        }


        /* ====================================================
           VERIFY TOKEN WITH SUPABASE AUTH
           ==================================================== */

        const {
            data: authData,
            error: authError
        } = await supabase.auth.getUser(
            accessToken
        );


        if (
            authError ||
            !authData?.user
        ) {

            console.error(
                'Admin token verification failed:',
                authError
            );

            return res.status(401).json({

                success: false,

                code: 'INVALID_TOKEN',

                message:
                    'Invalid or expired authentication token.'

            });

        }


        /* ====================================================
           AUTHENTICATED SUPABASE USER
           ==================================================== */

        const authUser =
            authData.user;


        /* ====================================================
           FIND MATCHING PROFILE
           ==================================================== */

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
                'id',
                authUser.id
            )
            .maybeSingle();


        /* ====================================================
           DATABASE LOOKUP ERROR
           ==================================================== */

        if (adminError) {

            console.error(
                'Admin profile verification error:',
                adminError
            );

            return res.status(500).json({

                success: false,

                code: 'ADMIN_PROFILE_LOOKUP_FAILED',

                message:
                    'Unable to verify administrator profile.'

            });

        }


        /* ====================================================
           PROFILE DOES NOT EXIST
           ==================================================== */

        if (!admin) {

            return res.status(403).json({

                success: false,

                code: 'ADMIN_PROFILE_NOT_FOUND',

                message:
                    'Administrator profile not found.'

            });

        }


        /* ====================================================
           VERIFY ROLE
           ==================================================== */

        if (
            String(admin.role)
                .toLowerCase()
            !== 'admin'
        ) {

            console.warn(
                'Unauthorized admin access attempt:',
                {
                    userId: authUser.id,
                    email: authUser.email,
                    role: admin.role
                }
            );

            return res.status(403).json({

                success: false,

                code: 'ADMIN_ACCESS_DENIED',

                message:
                    'Administrator access is required.'

            });

        }


        /* ====================================================
           VERIFY ACCOUNT STATUS
           ==================================================== */

        if (
            String(admin.status)
                .toLowerCase()
            !== 'active'
        ) {

            return res.status(403).json({

                success: false,

                code: 'ADMIN_ACCOUNT_INACTIVE',

                message:
                    'Administrator account is not active.'

            });

        }


        /* ====================================================
           VERIFY AUTH USER ID MATCHES PROFILE
           ==================================================== */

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


        /* ====================================================
           SUCCESS
           ==================================================== */

        return res.status(200).json({

            success: true,

            code: 'ADMIN_VERIFIED',

            message:
                'Administrator session verified successfully.',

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
                    admin.status,

                created_at:
                    admin.created_at,

                updated_at:
                    admin.updated_at

            }

        });

    } catch (error) {

        console.error(
            'Unexpected admin session verification error:',
            error
        );

        return res.status(500).json({

            success: false,

            code: 'INTERNAL_SERVER_ERROR',

            message:
                'An unexpected error occurred.'

        });

    }

});


/* ============================================================
   EXPORT
   ============================================================ */

module.exports = router;