/**
 * Supabase Client Configuration
 * 
 * Creates and exports Supabase client instances for database operations.
 * Uses environment variables for secure credential management.
 */

const { createClient } = require('@supabase/supabase-js');

// Validate required environment variables
const requiredEnvVars = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/**
 * Public Supabase client - respects RLS policies
 * Use this for user-facing operations
 */
const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Admin Supabase client - bypasses RLS policies
 * Use this only for server-side operations that need elevated privileges
 */
const supabaseAdmin = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

module.exports = {
  supabase,
  supabaseAdmin
};
