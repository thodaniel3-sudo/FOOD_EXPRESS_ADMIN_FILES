'use strict';

/**
 * ============================================================
 * FOOD EXPRESS
 * ADMINISTRATOR ROUTES
 * ============================================================
 *
 * FILE:
 *     server/src/routes/admin.routes.js
 *
 * PURPOSE:
 *     Protected API endpoints used by the Food Express
 *     administrator dashboard.
 *
 * IMPORTANT:
 *     This file is mounted in app.js as:
 *
 *         /api/admin
 *
 *     Therefore:
 *
 *         GET /dashboard
 *     becomes:
 *
 *         GET /api/admin/dashboard
 *
 * ============================================================
 *
 * SECURITY:
 *
 * Every protected route uses:
 *
 *     requireAdmin
 *
 * The middleware verifies:
 *
 *     1. Supabase access token
 *     2. Authenticated Supabase user
 *     3. fe_profiles record
 *     4. role = admin
 *     5. status = active
 *
 * ============================================================
 *
 * DATABASE TABLES USED:
 *
 *     fe_profiles
 *     fe_orders
 *     fe_order_items
 *     fe_order_assignments
 *     fe_riders
 *     fe_rider_assignments
 *
 * ============================================================
 *
 * IMPORTANT:
 *
 * This file uses the backend Supabase service-role client.
 *
 * NEVER expose the service-role key in frontend JavaScript.
 *
 * ============================================================
 */


// ============================================================
// IMPORT DEPENDENCIES
// ============================================================

const express = require('express');

const {
    requireAdmin
} = require('../middleware/auth.middleware');

const supabase = require('../config/supabase');


// ============================================================
// CREATE ROUTER
// ============================================================

const router = express.Router();


// ============================================================
// SMALL HELPER FUNCTIONS
// ============================================================

/**
 * Safely converts a Supabase result into an array.
 */
function safeArray(value) {

    return Array.isArray(value)
        ? value
        : [];

}


/**
 * Safely converts a possible numeric database value.
 *
 * Supabase numeric columns may arrive as strings.
 */
function safeNumber(value) {

    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return 0;
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : 0;

}


// ============================================================
// ADMIN DASHBOARD
// GET /api/admin/dashboard
// ============================================================
//
// Returns:
//
//     - Administrator information
//     - Customer statistics
//     - Rider statistics
//     - Administrator statistics
//     - Order statistics
//     - Payment placeholders
//
// ============================================================

router.get(
    '/dashboard',
    requireAdmin,
    async (req, res) => {

        try {

            // ====================================================
            // LOAD PROFILE STATISTICS
            // ====================================================

            const [
                customerResult,
                activeCustomerResult,
                riderResult,
                activeRiderResult,
                adminResult
            ] = await Promise.all([

                // ------------------------------------------------
                // TOTAL CUSTOMERS
                // ------------------------------------------------

                supabase
                    .from('fe_profiles')
                    .select(
                        'id',
                        {
                            count: 'exact',
                            head: true
                        }
                    )
                    .eq(
                        'role',
                        'customer'
                    ),


                // ------------------------------------------------
                // ACTIVE CUSTOMERS
                // ------------------------------------------------

                supabase
                    .from('fe_profiles')
                    .select(
                        'id',
                        {
                            count: 'exact',
                            head: true
                        }
                    )
                    .eq(
                        'role',
                        'customer'
                    )
                    .eq(
                        'status',
                        'active'
                    ),


                // ------------------------------------------------
                // TOTAL RIDERS
                // ------------------------------------------------

                supabase
                    .from('fe_profiles')
                    .select(
                        'id',
                        {
                            count: 'exact',
                            head: true
                        }
                    )
                    .eq(
                        'role',
                        'rider'
                    ),


                // ------------------------------------------------
                // ACTIVE RIDERS
                // ------------------------------------------------

                supabase
                    .from('fe_profiles')
                    .select(
                        'id',
                        {
                            count: 'exact',
                            head: true
                        }
                    )
                    .eq(
                        'role',
                        'rider'
                    )
                    .eq(
                        'status',
                        'active'
                    ),


                // ------------------------------------------------
                // ADMINISTRATORS
                // ------------------------------------------------

                supabase
                    .from('fe_profiles')
                    .select(
                        'id',
                        {
                            count: 'exact',
                            head: true
                        }
                    )
                    .eq(
                        'role',
                        'admin'
                    )

            ]);


            // ====================================================
            // CHECK PROFILE QUERY ERRORS
            // ====================================================

            const profileErrors = [

                customerResult.error,
                activeCustomerResult.error,
                riderResult.error,
                activeRiderResult.error,
                adminResult.error

            ].filter(Boolean);


            if (
                profileErrors.length > 0
            ) {

                console.error(
                    '[ADMIN DASHBOARD] Profile statistics errors:',
                    profileErrors
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'ADMIN_DASHBOARD_STATISTICS_FAILED',

                    message:
                        'Unable to load dashboard statistics.'

                });

            }


            // ====================================================
            // LOAD ORDER STATISTICS
            // ====================================================

            const {
                data: orders,
                error: ordersError
            } = await supabase

                .from('fe_orders')

                .select(
                    'id,status,total_amount'
                );


            if (
                ordersError
            ) {

                console.error(
                    '[ADMIN DASHBOARD] Order statistics error:',
                    ordersError
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'ADMIN_ORDER_STATISTICS_FAILED',

                    message:
                        'Unable to load order statistics.'

                });

            }


            const orderList =
                safeArray(orders);


            // ====================================================
            // ORDER STATUS COUNTS
            // ====================================================

            const totalOrders =
                orderList.length;


            const pendingOrders =
                orderList.filter(
                    order =>
                        order.status === 'pending'
                ).length;


            const confirmedOrders =
                orderList.filter(
                    order =>
                        order.status === 'confirmed'
                ).length;


            const preparingOrders =
                orderList.filter(
                    order =>
                        order.status === 'preparing'
                ).length;


            const readyOrders =
                orderList.filter(
                    order =>
                        order.status === 'ready'
                ).length;


            const assignedOrders =
                orderList.filter(
                    order =>
                        order.status === 'assigned'
                ).length;


            const outForDeliveryOrders =
                orderList.filter(
                    order =>
                        order.status === 'out_for_delivery'
                ).length;


            const deliveredOrders =
                orderList.filter(
                    order =>
                        order.status === 'delivered'
                ).length;


            const cancelledOrders =
                orderList.filter(
                    order =>
                        order.status === 'cancelled'
                ).length;


            // ====================================================
            // PAYMENT PLACEHOLDER
            // ====================================================
            //
            // We do not invent payment statistics because
            // the payment table was not supplied as part of
            // this admin dashboard database structure.
            //
            // ====================================================

            const paymentStatistics = {

                total: null,

                successful: null,

                pending: null,

                failed: null,

                revenue: null

            };


            // ====================================================
            // RETURN DASHBOARD
            // ====================================================

            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_DASHBOARD_SUCCESS',

                message:
                    'Administrator dashboard loaded successfully.',


                // ------------------------------------------------
                // ADMIN
                // ------------------------------------------------

                admin: {

                    id:
                        req.user.id,

                    full_name:
                        req.user.profile.full_name,

                    email:
                        req.user.email,

                    role:
                        req.user.role,

                    status:
                        req.user.status

                },


                // ------------------------------------------------
                // PROFILE STATISTICS
                // ------------------------------------------------

                statistics: {

                    customers:
                        customerResult.count || 0,

                    active_customers:
                        activeCustomerResult.count || 0,

                    riders:
                        riderResult.count || 0,

                    active_riders:
                        activeRiderResult.count || 0,

                    administrators:
                        adminResult.count || 0

                },


                // ------------------------------------------------
                // ORDER STATISTICS
                // ------------------------------------------------

                orders: {

                    total:
                        totalOrders,

                    pending:
                        pendingOrders,

                    confirmed:
                        confirmedOrders,

                    preparing:
                        preparingOrders,

                    ready:
                        readyOrders,

                    assigned:
                        assignedOrders,

                    out_for_delivery:
                        outForDeliveryOrders,

                    delivered:
                        deliveredOrders,

                    cancelled:
                        cancelledOrders

                },


                // ------------------------------------------------
                // PAYMENT STATISTICS
                // ------------------------------------------------

                payments:
                    paymentStatistics,


                // ------------------------------------------------
                // TIMESTAMP
                // ------------------------------------------------

                timestamp:
                    new Date().toISOString()

            });

        } catch (error) {

            console.error(
                '[ADMIN DASHBOARD] Unexpected error:',
                error
            );

            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_DASHBOARD_ERROR',

                message:
                    'Unable to load administrator dashboard.'

            });

        }

    }
);


// ============================================================
// ADMIN PROFILE
// GET /api/admin/profile
// ============================================================

router.get(
    '/profile',
    requireAdmin,
    async (req, res) => {

        try {

            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_PROFILE_SUCCESS',

                admin:
                    req.user.profile

            });

        } catch (error) {

            console.error(
                '[ADMIN PROFILE] Error:',
                error
            );

            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_PROFILE_ERROR',

                message:
                    'Unable to load administrator profile.'

            });

        }

    }
);


// ============================================================
// ADMIN SESSION
// GET /api/admin/me
// ============================================================

router.get(
    '/me',
    requireAdmin,
    async (req, res) => {

        return res.status(200).json({

            success: true,

            authenticated: true,

            admin: {

                id:
                    req.user.id,

                full_name:
                    req.user.profile.full_name,

                email:
                    req.user.email,

                role:
                    req.user.role,

                status:
                    req.user.status

            }

        });

    }
);


// ============================================================
// ADMIN STATISTICS
// GET /api/admin/statistics
// ============================================================

router.get(
    '/statistics',
    requireAdmin,
    async (req, res) => {

        try {

            // ====================================================
            // CUSTOMER COUNT
            // ====================================================

            const {
                count: customerCount,
                error: customerError
            } = await supabase

                .from('fe_profiles')

                .select(
                    'id',
                    {
                        count: 'exact',
                        head: true
                    }
                )

                .eq(
                    'role',
                    'customer'
                );


            if (
                customerError
            ) {

                console.error(
                    '[ADMIN STATISTICS] Customer error:',
                    customerError
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'CUSTOMER_STATISTICS_ERROR',

                    message:
                        'Unable to load customer statistics.'

                });

            }


            // ====================================================
            // RIDER COUNT
            // ====================================================

            const {
                count: riderCount,
                error: riderError
            } = await supabase

                .from('fe_profiles')

                .select(
                    'id',
                    {
                        count: 'exact',
                        head: true
                    }
                )

                .eq(
                    'role',
                    'rider'
                );


            if (
                riderError
            ) {

                console.error(
                    '[ADMIN STATISTICS] Rider error:',
                    riderError
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'RIDER_STATISTICS_ERROR',

                    message:
                        'Unable to load rider statistics.'

                });

            }


            // ====================================================
            // ADMIN COUNT
            // ====================================================

            const {
                count: adminCount,
                error: adminError
            } = await supabase

                .from('fe_profiles')

                .select(
                    'id',
                    {
                        count: 'exact',
                        head: true
                    }
                )

                .eq(
                    'role',
                    'admin'
                );


            if (
                adminError
            ) {

                console.error(
                    '[ADMIN STATISTICS] Admin error:',
                    adminError
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'ADMIN_COUNT_ERROR',

                    message:
                        'Unable to load administrator statistics.'

                });

            }


            // ====================================================
            // RETURN STATISTICS
            // ====================================================

            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_STATISTICS_SUCCESS',

                statistics: {

                    customers:
                        customerCount || 0,

                    riders:
                        riderCount || 0,

                    administrators:
                        adminCount || 0

                },

                timestamp:
                    new Date().toISOString()

            });

        } catch (error) {

            console.error(
                '[ADMIN STATISTICS] Unexpected error:',
                error
            );

            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_STATISTICS_ERROR',

                message:
                    'Unable to load administrator statistics.'

            });

        }

    }
);


// ============================================================
// ADMIN LOGOUT
// POST /api/admin/logout
// ============================================================
//
// Supabase authentication sessions are primarily controlled
// by the frontend.
//
// This endpoint confirms that the administrator session is
// currently valid.
//
// ============================================================

router.post(
    '/logout',
    requireAdmin,
    async (req, res) => {

        try {

            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_LOGOUT_SUCCESS',

                message:
                    'Administrator logout successful.'

            });

        } catch (error) {

            console.error(
                '[ADMIN LOGOUT] Error:',
                error
            );

            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_LOGOUT_ERROR',

                message:
                    'Unable to complete administrator logout.'

            });

        }

    }
);


// ============================================================
// ADMIN CUSTOMERS
// GET /api/admin/customers
// ============================================================
//
// Returns customer profiles.
//
// ============================================================

router.get(
    '/customers',
    requireAdmin,
    async (req, res) => {

        try {

            const {
                data,
                error
            } = await supabase

                .from('fe_profiles')

                .select(`
                    id,
                    full_name,
                    email,
                    phone,
                    address,
                    status,
                    created_at,
                    updated_at
                `)

                .eq(
                    'role',
                    'customer'
                )

                .order(
                    'created_at',
                    {
                        ascending: false
                    }
                );


            if (
                error
            ) {

                console.error(
                    '[ADMIN CUSTOMERS] Query error:',
                    error
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'ADMIN_CUSTOMERS_QUERY_ERROR',

                    message:
                        'Unable to load customers.'

                });

            }


            const customers =
                safeArray(data);


            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_CUSTOMERS_SUCCESS',

                count:
                    customers.length,

                customers,

                timestamp:
                    new Date().toISOString()

            });

        } catch (error) {

            console.error(
                '[ADMIN CUSTOMERS] Unexpected error:',
                error
            );

            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_CUSTOMERS_ERROR',

                message:
                    'Unable to load customer information.'

            });

        }

    }
);


// ============================================================
// ADMIN ORDERS
// GET /api/admin/orders
// ============================================================
//
// THIS IS THE IMPORTANT ORDER ENDPOINT.
//
// It returns:
//
//     1. Order
//     2. Customer profile
//     3. Order items
//     4. Customer/order assignment
//     5. Rider assignment
//
// Tables:
//
//     fe_orders
//     fe_profiles
//     fe_order_items
//     fe_order_assignments
//     fe_rider_assignments
//     fe_riders
//
// ============================================================

router.get(
    '/orders',
    requireAdmin,
    async (req, res) => {

        try {

            console.log(
                '[ADMIN ORDERS] Loading orders from Supabase...'
            );


            // ====================================================
            // STEP 1
            // LOAD ALL ORDERS
            // ====================================================
            //
            // We deliberately query fe_orders first.
            //
            // This guarantees that an order cannot disappear
            // simply because it does not yet have:
            //
            //     - order items
            //     - rider
            //     - assignment
            //
            // A newly-created order such as:
            //
            //     FE-38012791-8278
            //
            // must still appear.
            //
            // ====================================================

            const {
                data: orderRows,
                error: orderError,
                count: orderCount
            } = await supabase

                .from('fe_orders')

                .select(
                    `
                    id,
                    order_number,
                    customer_id,
                    status,
                    total_amount,
                    delivery_address,
                    created_at
                    `,
                    {
                        count: 'exact'
                    }
                )

                .order(
                    'created_at',
                    {
                        ascending: false
                    }
                );


            // ====================================================
            // CHECK ORDER QUERY
            // ====================================================

            if (
                orderError
            ) {

                console.error(
                    '[ADMIN ORDERS] fe_orders query failed:',
                    orderError
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'ADMIN_ORDERS_QUERY_ERROR',

                    message:
                        'Unable to load orders.',

                    details:
                        process.env.NODE_ENV === 'development'
                            ? orderError.message
                            : undefined

                });

            }


            const ordersFromDatabase =
                safeArray(orderRows);


            console.log(
                '[ADMIN ORDERS] fe_orders database count:',
                orderCount
            );

            console.log(
                '[ADMIN ORDERS] fe_orders rows returned:',
                ordersFromDatabase.length
            );


            // ====================================================
            // IMPORTANT DIAGNOSTIC CHECK
            // ====================================================
            //
            // If Supabase says there are rows but our array is
            // empty, log the situation clearly.
            //
            // This makes configuration/database problems much
            // easier to diagnose.
            //
            // ====================================================

            if (
                Number(orderCount || 0) > 0 &&
                ordersFromDatabase.length === 0
            ) {

                console.warn(
                    '[ADMIN ORDERS] Supabase reported orders but no rows were returned.'
                );

            }


            // ====================================================
            // STEP 2
            // COLLECT CUSTOMER IDS
            // ====================================================

            const customerIds = [
                ...new Set(
                    ordersFromDatabase

                        .map(
                            order =>
                                order.customer_id
                        )

                        .filter(Boolean)

                )
            ];


            // ====================================================
            // STEP 3
            // LOAD CUSTOMER PROFILES
            // ====================================================

            let customerProfiles = [];


            if (
                customerIds.length > 0
            ) {

                const {
                    data,
                    error
                } = await supabase

                    .from('fe_profiles')

                    .select(
                        `
                        id,
                        full_name,
                        email,
                        phone,
                        address,
                        role,
                        status
                        `
                    )

                    .in(
                        'id',
                        customerIds
                    );


                if (
                    error
                ) {

                    console.error(
                        '[ADMIN ORDERS] Customer profile query failed:',
                        error
                    );

                } else {

                    customerProfiles =
                        safeArray(data);

                }

            }


            // ====================================================
            // STEP 4
            // CREATE CUSTOMER LOOKUP
            // ====================================================

            const customerMap =
                new Map();


            customerProfiles.forEach(
                customer => {

                    customerMap.set(
                        String(customer.id),
                        customer
                    );

                }
            );


            // ====================================================
            // STEP 5
            // LOAD ORDER ITEMS
            // ====================================================
            //
            // The order must NOT depend on this query.
            //
            // If order items are missing for any reason, the
            // order itself will STILL appear.
            //
            // ====================================================

            const orderIds =
                ordersFromDatabase

                    .map(
                        order =>
                            order.id
                    )

                    .filter(Boolean);


            let orderItems = [];


            if (
                orderIds.length > 0
            ) {

                const {
                    data,
                    error
                } = await supabase

                    .from('fe_order_items')

                    .select(
                        `
                        id,
                        order_id,
                        product_id,
                        product_name,
                        unit_price,
                        quantity,
                        line_total,
                        created_at
                        `
                    )

                    .in(
                        'order_id',
                        orderIds
                    )

                    .order(
                        'created_at',
                        {
                            ascending: true
                        }
                    );


                if (
                    error
                ) {

                    console.error(
                        '[ADMIN ORDERS] Order items query failed:',
                        error
                    );

                } else {

                    orderItems =
                        safeArray(data);

                }

            }


            // ====================================================
            // STEP 6
            // GROUP ORDER ITEMS
            // ====================================================

            const orderItemsMap =
                new Map();


            orderItems.forEach(
                item => {

                    const key =
                        String(
                            item.order_id
                        );


                    if (
                        !orderItemsMap.has(key)
                    ) {

                        orderItemsMap.set(
                            key,
                            []
                        );

                    }


                    orderItemsMap
                        .get(key)
                        .push(item);

                }
            );


            // ====================================================
            // STEP 7
            // LOAD ORDER ASSIGNMENTS
            // ====================================================
            //
            // This is your:
            //
            //     fe_order_assignments
            //
            // table.
            //
            // ====================================================

            let orderAssignments = [];


            if (
                orderIds.length > 0
            ) {

                const {
                    data,
                    error
                } = await supabase

                    .from('fe_order_assignments')

                    .select(
                        `
                        id,
                        order_id,
                        customer_id,
                        rider_id,
                        status,
                        assigned_at,
                        accepted_at,
                        picked_up_at,
                        in_transit_at,
                        delivered_at,
                        cancelled_at,
                        rider_note,
                        customer_note,
                        created_at,
                        updated_at
                        `
                    )

                    .in(
                        'order_id',
                        orderIds
                    );


                if (
                    error
                ) {

                    console.error(
                        '[ADMIN ORDERS] fe_order_assignments query failed:',
                        error
                    );

                } else {

                    orderAssignments =
                        safeArray(data);

                }

            }


            // ====================================================
            // STEP 8
            // GROUP ORDER ASSIGNMENTS
            // ====================================================

            const orderAssignmentMap =
                new Map();


            orderAssignments.forEach(
                assignment => {

                    orderAssignmentMap.set(
                        String(
                            assignment.order_id
                        ),
                        assignment
                    );

                }
            );


            // ====================================================
            // STEP 9
            // LOAD RIDER ASSIGNMENTS
            // ====================================================
            //
            // This is your:
            //
            //     fe_rider_assignments
            //
            // table.
            //
            // ====================================================

            let riderAssignments = [];


            if (
                orderIds.length > 0
            ) {

                const {
                    data,
                    error
                } = await supabase

                    .from('fe_rider_assignments')

                    .select(
                        `
                        id,
                        order_id,
                        rider_id,
                        assigned_by,
                        status,
                        assigned_at,
                        accepted_at,
                        picked_up_at,
                        out_for_delivery_at,
                        completed_at,
                        cancelled_at,
                        cancellation_reason,
                        updated_at
                        `
                    )

                    .in(
                        'order_id',
                        orderIds
                    )

                    .order(
                        'assigned_at',
                        {
                            ascending: false
                        }
                    );


                if (
                    error
                ) {

                    console.error(
                        '[ADMIN ORDERS] fe_rider_assignments query failed:',
                        error
                    );

                } else {

                    riderAssignments =
                        safeArray(data);

                }

            }


            // ====================================================
            // STEP 10
            // LOAD RIDER IDS
            // ====================================================

            const riderIds = [

                ...new Set(

                    [

                        ...riderAssignments
                            .map(
                                assignment =>
                                    assignment.rider_id
                            ),

                        ...orderAssignments
                            .map(
                                assignment =>
                                    assignment.rider_id
                            )

                    ]

                    .filter(Boolean)

                )

            ];


            // ====================================================
            // STEP 11
            // LOAD RIDER PROFILES
            // ====================================================

            let riderProfiles = [];


            if (
                riderIds.length > 0
            ) {

                const {
                    data,
                    error
                } = await supabase

                    .from('fe_profiles')

                    .select(
                        `
                        id,
                        full_name,
                        email,
                        phone,
                        address,
                        role,
                        status
                        `
                    )

                    .in(
                        'id',
                        riderIds
                    );


                if (
                    error
                ) {

                    console.error(
                        '[ADMIN ORDERS] Rider profile query failed:',
                        error
                    );

                } else {

                    riderProfiles =
                        safeArray(data);

                }

            }


            // ====================================================
            // STEP 12
            // LOAD RIDER DETAILS
            // ====================================================
            //
            // This is your:
            //
            //     fe_riders
            //
            // table.
            //
            // ====================================================

            let riderDetails = [];


            if (
                riderIds.length > 0
            ) {

                const {
                    data,
                    error
                } = await supabase

                    .from('fe_riders')

                    .select(
                        `
                        id,
                        rider_code,
                        status,
                        vehicle_type,
                        vehicle_reference,
                        emergency_contact_name,
                        emergency_contact_phone,
                        joined_at,
                        updated_at
                        `
                    )

                    .in(
                        'id',
                        riderIds
                    );


                if (
                    error
                ) {

                    console.error(
                        '[ADMIN ORDERS] fe_riders query failed:',
                        error
                    );

                } else {

                    riderDetails =
                        safeArray(data);

                }

            }


            // ====================================================
            // CREATE RIDER LOOKUPS
            // ====================================================

            const riderProfileMap =
                new Map();


            riderProfiles.forEach(
                rider => {

                    riderProfileMap.set(
                        String(rider.id),
                        rider
                    );

                }
            );


            const riderDetailsMap =
                new Map();


            riderDetails.forEach(
                rider => {

                    riderDetailsMap.set(
                        String(rider.id),
                        rider
                    );

                }
            );


            // ====================================================
            // CREATE RIDER ASSIGNMENT LOOKUP
            // ====================================================
            //
            // Multiple historical assignments may exist.
            //
            // The first assignment is used because the query is
            // ordered newest first.
            //
            // ====================================================

            const riderAssignmentMap =
                new Map();


            riderAssignments.forEach(
                assignment => {

                    const orderId =
                        String(
                            assignment.order_id
                        );


                    if (
                        !riderAssignmentMap.has(
                            orderId
                        )
                    ) {

                        riderAssignmentMap.set(
                            orderId,
                            assignment
                        );

                    }

                }
            );


            // ====================================================
            // STEP 13
            // BUILD FINAL ADMIN ORDER OBJECTS
            // ====================================================
            //
            // IMPORTANT:
            //
            // Every row from fe_orders remains in the response.
            //
            // Related information is optional.
            //
            // Therefore:
            //
            //     order without rider
            //
            // is still displayed.
            //
            // ====================================================

            const orders =
                ordersFromDatabase.map(
                    order => {

                        const customer =
                            customerMap.get(
                                String(
                                    order.customer_id
                                )
                            ) || null;


                        const items =
                            orderItemsMap.get(
                                String(
                                    order.id
                                )
                            ) || [];


                        const orderAssignment =
                            orderAssignmentMap.get(
                                String(
                                    order.id
                                )
                            ) || null;


                        const riderAssignment =
                            riderAssignmentMap.get(
                                String(
                                    order.id
                                )
                            ) || null;


                        const selectedRiderId =
                            riderAssignment?.rider_id ||
                            orderAssignment?.rider_id ||
                            null;


                        const riderProfile =
                            selectedRiderId
                                ? (
                                    riderProfileMap.get(
                                        String(
                                            selectedRiderId
                                        )
                                    ) || null
                                )
                                : null;


                        const rider =
                            selectedRiderId
                                ? (
                                    riderDetailsMap.get(
                                        String(
                                            selectedRiderId
                                        )
                                    ) || null
                                )
                                : null;


                        return {

                            // ------------------------------------
                            // ORIGINAL ORDER DATA
                            // ------------------------------------

                            ...order,


                            // ------------------------------------
                            // CUSTOMER
                            // ------------------------------------

                            customer:
                                customer,


                            // ------------------------------------
                            // ORDER ITEMS
                            // ------------------------------------

                            items:
                                items,


                            // ------------------------------------
                            // ORDER ASSIGNMENT
                            // ------------------------------------

                            order_assignment:
                                orderAssignment,


                            // ------------------------------------
                            // RIDER ASSIGNMENT
                            // ------------------------------------

                            rider_assignment:
                                riderAssignment,


                            // ------------------------------------
                            // RIDER PROFILE
                            // ------------------------------------

                            rider_profile:
                                riderProfile,


                            // ------------------------------------
                            // RIDER DETAILS
                            // ------------------------------------

                            rider:
                                rider

                        };

                    }
                );


            // ====================================================
            // FINAL DIAGNOSTIC LOG
            // ====================================================

            console.log(
                '[ADMIN ORDERS] Final orders returned:',
                orders.length
            );


            if (
                orders.length > 0
            ) {

                console.log(
                    '[ADMIN ORDERS] First order:',
                    {
                        id:
                            orders[0].id,

                        order_number:
                            orders[0].order_number,

                        customer_id:
                            orders[0].customer_id,

                        status:
                            orders[0].status,

                        total_amount:
                            orders[0].total_amount,

                        customer:
                            orders[0].customer
                                ? 'FOUND'
                                : 'NOT FOUND',

                        items:
                            orders[0].items.length,

                        rider:
                            orders[0].rider
                                ? 'ASSIGNED'
                                : 'NOT ASSIGNED'

                    }
                );

            }


            // ====================================================
            // RETURN ORDERS
            // ====================================================

            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_ORDERS_SUCCESS',

                count:
                    orders.length,

                orders,

                timestamp:
                    new Date().toISOString()

            });


        } catch (error) {

            // ====================================================
            // UNEXPECTED ERROR
            // ====================================================

            console.error(
                '[ADMIN ORDERS] Unexpected error:',
                error
            );


            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_ORDERS_ERROR',

                message:
                    'Unable to load order information.',

                details:
                    process.env.NODE_ENV === 'development'
                        ? error.message
                        : undefined

            });

        }

    }
);


// ============================================================
// ADMIN RIDERS
// GET /api/admin/riders
// ============================================================
//
// Returns:
//
//     1. Rider profile from fe_profiles
//     2. Rider-specific information from fe_riders
//
// The endpoint is designed to support riders that have not
// yet been assigned to any order.
//
// ============================================================

router.get(
    '/riders',
    requireAdmin,
    async (req, res) => {

        try {

            console.log(
                '[ADMIN RIDERS] Loading riders from Supabase...'
            );


            // ====================================================
            // STEP 1
            // LOAD RIDER PROFILES
            // ====================================================

            const {
                data: profiles,
                error: profileError
            } = await supabase

                .from('fe_profiles')

                .select(
                    `
                    id,
                    full_name,
                    email,
                    phone,
                    address,
                    role,
                    status,
                    created_at,
                    updated_at
                    `
                )

                .eq(
                    'role',
                    'rider'
                )

                .order(
                    'created_at',
                    {
                        ascending: false
                    }
                );


            if (
                profileError
            ) {

                console.error(
                    '[ADMIN RIDERS] fe_profiles query failed:',
                    profileError
                );

                return res.status(500).json({

                    success: false,

                    code:
                        'ADMIN_RIDERS_QUERY_ERROR',

                    message:
                        'Unable to load riders.'

                });

            }


            const riderProfiles =
                safeArray(profiles);


            console.log(
                '[ADMIN RIDERS] Rider profiles found:',
                riderProfiles.length
            );


            // ====================================================
            // STEP 2
            // GET RIDER IDS
            // ====================================================

            const riderIds =
                riderProfiles

                    .map(
                        rider =>
                            rider.id
                    )

                    .filter(Boolean);


            // ====================================================
            // STEP 3
            // LOAD fe_riders DETAILS
            // ====================================================

            let riderDetails = [];


            if (
                riderIds.length > 0
            ) {

                const {
                    data,
                    error
                } = await supabase

                    .from('fe_riders')

                    .select(
                        `
                        id,
                        rider_code,
                        status,
                        vehicle_type,
                        vehicle_reference,
                        emergency_contact_name,
                        emergency_contact_phone,
                        joined_at,
                        updated_at
                        `
                    )

                    .in(
                        'id',
                        riderIds
                    );


                if (
                    error
                ) {

                    console.error(
                        '[ADMIN RIDERS] fe_riders query failed:',
                        error
                    );

                    return res.status(500).json({

                        success: false,

                        code:
                            'ADMIN_RIDER_DETAILS_QUERY_ERROR',

                        message:
                            'Unable to load rider details.'

                    });

                }


                riderDetails =
                    safeArray(data);

            }


            // ====================================================
            // STEP 4
            // CREATE RIDER DETAILS MAP
            // ====================================================

            const riderDetailsMap =
                new Map();


            riderDetails.forEach(
                rider => {

                    riderDetailsMap.set(
                        String(rider.id),
                        rider
                    );

                }
            );


            // ====================================================
            // STEP 5
            // COMBINE PROFILE + RIDER DETAILS
            // ====================================================

            const riders =
                riderProfiles.map(
                    profile => {

                        const details =
                            riderDetailsMap.get(
                                String(profile.id)
                            ) || null;


                        return {

                            // ------------------------------------
                            // PROFILE
                            // ------------------------------------

                            ...profile,


                            // ------------------------------------
                            // RIDER RECORD
                            // ------------------------------------

                            rider:
                                details,


                            // ------------------------------------
                            // CONVENIENT RIDER FIELDS
                            // ------------------------------------

                            rider_code:
                                details?.rider_code || null,

                            rider_status:
                                details?.status ||
                                profile.status ||
                                null,

                            vehicle_type:
                                details?.vehicle_type ||
                                null,

                            vehicle_reference:
                                details?.vehicle_reference ||
                                null,

                            emergency_contact_name:
                                details?.emergency_contact_name ||
                                null,

                            emergency_contact_phone:
                                details?.emergency_contact_phone ||
                                null,

                            joined_at:
                                details?.joined_at ||
                                null

                        };

                    }
                );


            // ====================================================
            // RETURN RIDERS
            // ====================================================

            return res.status(200).json({

                success: true,

                code:
                    'ADMIN_RIDERS_SUCCESS',

                count:
                    riders.length,

                riders,

                timestamp:
                    new Date().toISOString()

            });

        } catch (error) {

            console.error(
                '[ADMIN RIDERS] Unexpected error:',
                error
            );

            return res.status(500).json({

                success: false,

                code:
                    'ADMIN_RIDERS_ERROR',

                message:
                    'Unable to load rider information.',

                details:
                    process.env.NODE_ENV === 'development'
                        ? error.message
                        : undefined

            });

        }

    }
);


// ============================================================
// EXPORT ROUTER
// ============================================================

module.exports = router;