import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function cleanEnv(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']|["']$/g, '').trim();
}

export const SUPABASE_PROJECT_REF = 'gqzaguqknquypauocsog';
export const SUPABASE_URL =
  cleanEnv(import.meta.env.VITE_SUPABASE_URL) ||
  cleanEnv(import.meta.env.NEXT_PUBLIC_SUPABASE_URL) ||
  `https://${SUPABASE_PROJECT_REF}.supabase.co`;

const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_yMBOIDPhv-WTE6ZLT_wQfw_pQeozc42';

export const SUPABASE_PUBLISHABLE_KEY =
  cleanEnv(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY) ||
  cleanEnv(import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
  cleanEnv(import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured =
  Boolean(SUPABASE_URL) &&
  Boolean(SUPABASE_PUBLISHABLE_KEY) &&
  SUPABASE_PUBLISHABLE_KEY !== 'YOUR_SUPABASE_PUBLISHABLE_KEY';

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY || 'public-anon-placeholder-configure-env',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Configuração Supabase em falta: defina a variável VITE_SUPABASE_PUBLISHABLE_KEY nas variáveis de ambiente.'
    );
  }
}
