// lib/supabaseClient.js
// Reads your project's URL + anon (public) key from environment variables.
// Get both from: Supabase dashboard → Project Settings → API

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// A client for one upload that reports progress. It holds no session, and
// its own storage key keeps it apart from the client above.
export function uploadClient(fetchImpl) {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'sarp-upload' },
    global: { fetch: fetchImpl },
  })
}
