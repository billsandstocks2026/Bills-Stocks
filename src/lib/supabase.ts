import { createClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(rawUrl?: string): string {
  let url = (rawUrl || '').trim();
  // Strip trailing slashes
  url = url.replace(/\/+$/, '');
  // Strip /rest/v1 or /rest or /auth/v1 if inadvertently appended
  url = url.replace(/\/(rest|auth)(\/v\d+)?\/?$/i, '');
  return url;
}

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder-crackers.supabase.co';
const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key').trim();

export const isConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('placeholder') &&
  !supabaseUrl.includes('dummy')
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
  },
});

/**
 * Lightweight check if Supabase is reachable
 */
export async function testSupabaseConnection(): Promise<boolean> {
  if (!navigator.onLine || !isConfigured) {
    return false;
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const { error } = await supabase.from('products').select('id', { head: true, count: 'exact' }).abortSignal(controller.signal);
    clearTimeout(timeout);
    return !error;
  } catch {
    return false;
  }
}
