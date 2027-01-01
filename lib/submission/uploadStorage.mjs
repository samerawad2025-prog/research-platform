// lib/submission/uploadStorage.mjs
//
// What the submission page needs from Supabase: sending one file to a signed
// upload address. This is the storage client the full Supabase client uses
// inside, without its sign-in, database and live-update parts, so a phone on
// a slow connection has less to download before the form appears. It is
// loaded with the form, never fetched at the moment of upload.
//
// scripts/test-submit-loading.js checks that it sends the same request the
// full client would.

import { StorageClient } from '@supabase/storage-js'

export function uploadStorage(fetchImpl, url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  const base = String(url || '').trim().replace(/\/?$/, '/')
  return new StorageClient(new URL('storage/v1', base).href, { apikey: key, Authorization: `Bearer ${key}` }, fetchImpl)
}
