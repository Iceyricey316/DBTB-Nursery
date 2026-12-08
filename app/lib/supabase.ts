import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Browser-safe client. Uses only the publishable key; access is enforced by RLS.
// The secret key is never imported by app code (it isn't VITE_-prefixed, so
// Vite won't expose it even by accident).
let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.');
  }
  client = createClient(url, key, {
    auth: { persistSession: typeof window !== 'undefined' },
  });
  return client;
}
