// ============================================================================
// Supabase Official Client Configuration
// Supports both .env variables and runtime localStorage override for
// easy live-switching without rebuilding the app.
// ============================================================================

import { createClient } from '@supabase/supabase-js';

// Allow runtime override via localStorage (set through Settings page)
const runtimeUrl = typeof window !== 'undefined'
  ? (localStorage.getItem('alumniconnect_supabase_url') || '')
  : '';

const supabaseUrl =
  runtimeUrl ||
  import.meta.env.VITE_SUPABASE_URL ||
  '';

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseUrl.includes('placeholder-project') &&
    supabaseUrl.includes('.supabase.co') &&
    !supabaseAnonKey.includes('your-anon-or-publishable-key') &&
    !supabaseAnonKey.includes('placeholder')
);

// Always create a client (falls back to placeholders gracefully)
export const supabase = createClient(
  supabaseUrl || 'https://placeholder-project.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

// Log configuration status on startup
if (typeof window !== 'undefined') {
  if (isSupabaseConfigured) {
    console.log(
      '%c[DreamConnect] %c✅ Supabase Live Mode active',
      'color: #22c55e; font-weight: bold;',
      'color: #10b981; font-weight: bold;'
    );
  } else {
    console.info(
      '%c[DreamConnect] %c📦 Running in Demo Mode (In-memory store). Set VITE_SUPABASE_URL in .env or via Settings page to go live.',
      'color: #22c55e; font-weight: bold;',
      'color: #f59e0b; font-weight: bold;'
    );
  }
}
