const { createClient } = require('@supabase/supabase-js');

// ============================================================
// SUPABASE SERVER CONFIGURATION
// ============================================================

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ------------------------------------------------------------
// VALIDATION
// ------------------------------------------------------------

if (!supabaseUrl) {
throw new Error('SUPABASE_URL is missing from .env');
}

if (!supabaseServiceRoleKey) {
throw new Error(
'SUPABASE_SERVICE_ROLE_KEY is missing from .env'
);
}

// ------------------------------------------------------------
// SERVER-SIDE SUPABASE CLIENT
//
// This client uses the service-role key.
//
// IMPORTANT:
// This file must ONLY be used by the backend.
// Never expose this key to frontend JavaScript.
// ------------------------------------------------------------

const supabase = createClient(
supabaseUrl,
supabaseServiceRoleKey,
{
auth: {
autoRefreshToken: false,
persistSession: false
}
}
);

module.exports = supabase;
