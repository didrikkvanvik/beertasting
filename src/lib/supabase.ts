import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
/**
 * Supabase now calls the public key the "publishable key" (sb_publishable_…).
 * The legacy "anon" key works too, so either variable name is accepted.
 */
const anonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as
  | string
  | undefined

/** True when both Supabase env vars are present at build time. */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * Shared Supabase client. `null` when env vars are missing so the app can render
 * a setup hint instead of crashing.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: false },
      realtime: { params: { eventsPerSecond: 10 } },
    })
  : null

/** Returns the client or throws; use inside code paths that only run when configured. */
export const getSupabase = (): SupabaseClient => {
  if (!supabase) {
    throw new Error('Supabase er ikke konfigurert. Sjekk VITE_SUPABASE_URL og VITE_SUPABASE_PUBLISHABLE_KEY.')
  }
  return supabase
}
