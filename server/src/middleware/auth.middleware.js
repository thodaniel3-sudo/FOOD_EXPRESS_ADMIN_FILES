'use strict';

const supabase = require('../config/supabase');

// ============================================================
// FOOD EXPRESS
// AUTHENTICATION & AUTHORIZATION MIDDLEWARE
// ============================================================
//
// Responsibilities:
//
// 1. Read Supabase Bearer access token.
// 2. Verify the token with Supabase.
// 3. Load the matching Food Express profile.
// 4. Attach authenticated user to req.user.
// 5. Protect routes by role.
//
// Available middleware:
//
// requireAuth
// requireAdmin
// requireCustomer
// requireRider
// requireRoles
//
// IMPORTANT
//
// Role middleware already performs authentication.
//
// Therefore:
//
//     requireAdmin
//     requireCustomer
//     requireRider
//     requireRoles
//
// MUST NOT be preceded by requireAuth.
//
// Example:
//
//     router.get('/', requireCustomer, handler);
//
// NOT:
//
//     router.get('/', requireAuth, requireCustomer, handler);
//
// ============================================================


// ============================================================
// GET BEARER TOKEN
// ============================================================

const getBearerToken = (req) => {

    const authorization =
        req.headers.authorization;

    if (
        !authorization ||
        typeof authorization !== 'string'
    ) {
        return null;
    }

    const parts =
        authorization
            .trim()
            .split(/\s+/);

    if (
        parts.length !== 2 ||
        parts[0].toLowerCase() !== 'bearer'
    ) {
        return null;
    }

    const token =
        parts[1].trim();

    if (!token) {
        return null;
    }

    return token;

};


// ============================================================
// REQUIRE AUTHENTICATION
// ============================================================

const requireAuth = async (
    req,
    res,
    next
) => {

    try {

        // ----------------------------------------------------
        // GET ACCESS TOKEN
        // ----------------------------------------------------

        const accessToken =
            getBearerToken(req);

        if (!accessToken) {

            return res.status(401).json({

                success: false,

                code:
                    'AUTH_TOKEN_REQUIRED',

                message:
                    'Authentication token is required.'

            });

        }


        // ----------------------------------------------------
        // VERIFY SUPABASE ACCESS TOKEN
        // ----------------------------------------------------

        const {
            data: userData,
            error: userError
        } = await supabase.auth.getUser(
            accessToken
        );


        if (
            userError ||
            !userData ||
            !userData.user
        ) {

            console.error(
                'Supabase token verification failed:',
                userError
            );

            return res.status(401).json({

                success: false,

                code:
                    'INVALID_AUTH_TOKEN',

                message:
                    'Your authentication session is invalid or has expired.'

            });

        }


        // ----------------------------------------------------
        // SUPABASE AUTH USER
        // ----------------------------------------------------

        const authUser =
            userData.user;


        // ----------------------------------------------------
        // LOAD FOOD EXPRESS PROFILE
        // ----------------------------------------------------

        const {
            data: profile,
            error: profileError
        } = await supabase

            .from('fe_profiles')

            .select(`
                id,
                customer_code,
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


        // ----------------------------------------------------
        // PROFILE LOOKUP ERROR
        // ----------------------------------------------------

        if (profileError) {

            console.error(
                'Food Express profile lookup failed:',
                profileError
            );

            return res.status(500).json({

                success: false,

                code:
                    'PROFILE_LOOKUP_FAILED',

                message:
                    'Unable to load your Food Express profile.'

            });

        }


        // ----------------------------------------------------
        // PROFILE DOES NOT EXIST
        // ----------------------------------------------------

        if (!profile) {

            return res.status(403).json({

                success: false,

                code:
                    'PROFILE_NOT_FOUND',

                message:
                    'No Food Express profile is associated with this account.'

            });

        }


        // ----------------------------------------------------
        // CHECK ACCOUNT STATUS
        // ----------------------------------------------------

        const accountStatus =
            String(
                profile.status || 'active'
            )
                .trim()
                .toLowerCase();


        if (
            accountStatus !== 'active'
        ) {

            return res.status(403).json({

                success: false,

                code:
                    'ACCOUNT_INACTIVE',

                message:
                    'Your Food Express account is not active.'

            });

        }


        // ----------------------------------------------------
        // NORMALIZE ROLE
        // ----------------------------------------------------

        const role =
            String(
                profile.role || ''
            )
                .trim()
                .toLowerCase();


        if (!role) {

            console.error(
                'Food Express profile has no role:',
                {
                    userId: authUser.id
                }
            );

            return res.status(403).json({

                success: false,

                code:
                    'USER_ROLE_MISSING',

                message:
                    'Your Food Express account does not have an assigned role.'

            });

        }


        // ----------------------------------------------------
        // VERIFY AUTH EMAIL AGAINST PROFILE EMAIL
        // ----------------------------------------------------

        if (
            authUser.email &&
            profile.email &&
            authUser.email
                .trim()
                .toLowerCase() !==
            profile.email
                .trim()
                .toLowerCase()
        ) {

            console.error(
                'Auth/profile email mismatch:',
                {
                    authUserId:
                        authUser.id,

                    authEmail:
                        authUser.email,

                    profileEmail:
                        profile.email
                }
            );

            return res.status(403).json({

                success: false,

                code:
                    'PROFILE_AUTH_MISMATCH',

                message:
                    'Authentication profile verification failed.'

            });

        }


        // ----------------------------------------------------
        // ATTACH VERIFIED USER
        // ----------------------------------------------------

        req.user = {

            id:
                authUser.id,

            email:
                authUser.email ||
                profile.email,

            auth:
                authUser,

            profile:
                profile,

            role:
                role,

            status:
                accountStatus

        };


        // ----------------------------------------------------
        // CONTINUE
        // ----------------------------------------------------

        return next();

    }

    catch (error) {

        console.error(
            'Authentication middleware error:',
            error
        );

        return res.status(500).json({

            success: false,

            code:
                'AUTH_MIDDLEWARE_ERROR',

            message:
                'An authentication error occurred.'

        });

    }

};


// ============================================================
// REQUIRE ADMIN
// ============================================================

const requireAdmin = (
    req,
    res,
    next
) => {

    return requireAuth(
        req,
        res,
        () => {

            if (
                !req.user ||
                req.user.role !== 'admin'
            ) {

                return res.status(403).json({

                    success: false,

                    code:
                        'ADMIN_ACCESS_REQUIRED',

                    message:
                        'Administrator access is required.'

                });

            }

            return next();

        }
    );

};


// ============================================================
// REQUIRE CUSTOMER
// ============================================================

const requireCustomer = (
    req,
    res,
    next
) => {

    return requireAuth(
        req,
        res,
        () => {

            if (
                !req.user ||
                req.user.role !== 'customer'
            ) {

                return res.status(403).json({

                    success: false,

                    code:
                        'CUSTOMER_ACCESS_REQUIRED',

                    message:
                        'Customer access is required.'

                });

            }

            return next();

        }
    );

};


// ============================================================
// REQUIRE RIDER
// ============================================================

const requireRider = (
    req,
    res,
    next
) => {

    return requireAuth(
        req,
        res,
        () => {

            if (
                !req.user ||
                req.user.role !== 'rider'
            ) {

                return res.status(403).json({

                    success: false,

                    code:
                        'RIDER_ACCESS_REQUIRED',

                    message:
                        'Rider access is required.'

                });

            }

            return next();

        }
    );

};


// ============================================================
// REQUIRE ONE OF MULTIPLE ROLES
// ============================================================

const requireRoles = (
    ...allowedRoles
) => {

    const normalizedRoles =
        allowedRoles
            .map(
                role =>
                    String(role)
                        .trim()
                        .toLowerCase()
            )
            .filter(Boolean);


    return (
        req,
        res,
        next
    ) => {

        return requireAuth(
            req,
            res,
            () => {

                if (
                    !req.user ||
                    !normalizedRoles.includes(
                        req.user.role
                    )
                ) {

                    return res.status(403).json({

                        success: false,

                        code:
                            'INSUFFICIENT_PERMISSIONS',

                        message:
                            'You do not have permission to access this resource.'

                    });

                }

                return next();

            }
        );

    };

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getBearerToken,

    requireAuth,

    requireAdmin,

    requireCustomer,

    requireRider,

    requireRoles

};