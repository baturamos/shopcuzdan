import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { HttpError } from './http.js';

let cachedClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new HttpError(
      500,
      'Veritabanı yapılandırması eksik (SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlanmalıdır).'
    );
  }

  cachedClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}
