import supabase from "../config/supabase.js";


export async function requireAdmin(req, res, next) {

    try {

        // =====================================
        // GET AUTHORIZATION HEADER
        // =====================================

        const authorization =
            req.headers.authorization;


        if (!authorization) {

            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }


        // =====================================
        // CHECK BEARER TOKEN
        // =====================================

        if (
            !authorization.startsWith("Bearer ")
        ) {

            return res.status(401).json({
                success: false,
                message: "Invalid authorization format."
            });
        }


        const token =
            authorization.substring(7);


        if (!token) {

            return res.status(401).json({
                success: false,
                message: "Authentication token is missing."
            });
        }


        // =====================================
        // VERIFY SUPABASE USER
        // =====================================

        const {
            data: {
                user
            },
            error: userError
        } = await supabase.auth.getUser(token);


        if (userError || !user) {

            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token."
            });
        }


        // =====================================
        // CHECK USER ROLE
        // =====================================

        /*
            We check the role from Supabase
            user metadata.

            Depending on how your project stores
            the admin role, this can be adjusted
            to check your admin table instead.
        */

        const role =
            user.user_metadata?.role;


        if (role !== "admin") {

            return res.status(403).json({
                success: false,
                message: "Administrator access required."
            });
        }


        // =====================================
        // ATTACH USER TO REQUEST
        // =====================================

        req.user = user;

        req.admin = {
            id: user.id,
            email: user.email,
            role: role
        };


        next();


    } catch (error) {

        console.error(
            "Admin authentication error:",
            error
        );


        return res.status(500).json({
            success: false,
            message: "Authentication service error."
        });
    }
}