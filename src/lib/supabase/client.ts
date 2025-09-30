import { createBrowserClient } from '@supabase/ssr'
import { Database } from '../../types/supabase' // Corrected relative path

// Create Supabase client with explicit configuration
export const createClient = () => {
  // Verify environment variables are available
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  console.log('Supabase URL Env Var:', supabaseUrl);
  console.log('Supabase Anon Key Env Var:', supabaseAnonKey ? 'Loaded' : 'MISSING or undefined');
  
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase environment variables!');
    throw new Error('Supabase configuration is incomplete. Please check your environment variables.');
  }

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}

// Also consider creating a server client for server-side actions/components
// using createServerClient from '@supabase/auth-helpers-nextjs'
// in a separate file like lib/supabase/server.ts