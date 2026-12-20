import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Safe environment resolver:
// Prioritizes runtime-injected public variables from Cloud Run (window.__ENV__),
// falling back to Vite build-time variables (import.meta.env).
const getEnvVar = (key: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string => {
  if (typeof window !== 'undefined' && (window as unknown as { __ENV__?: Record<string, string> }).__ENV__?.[key]) {
    return (window as unknown as { __ENV__: Record<string, string> }).__ENV__[key];
  }
  return (import.meta.env[key] as string) || '';
};

const supabaseUrl = getEnvVar('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY');

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== 'MY_SUPABASE_URL' &&
  !supabaseUrl.includes('example.supabase.co')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
