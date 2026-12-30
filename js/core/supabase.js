// Client Supabase con sessione persistente
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../config.js';
import { createClient } from './vendor.js';

// Inizializzazione del client Supabase con persistenza e refresh automatico della sessione
export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true }
});
