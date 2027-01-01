// Supabase client with persistent session
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../config.js';
import { createClient } from './vendor.js';

// Initializing the Supabase client with persistence and automatic session refresh
export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true }
});
