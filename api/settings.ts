import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from './_lib/supabase.js';
import { HttpError, handleError, handlePreflight, sendJson } from './_lib/http.js';

const PUBLIC_KEYS = [
  'site_name',
  'site_tagline',
  'header_logo_url',
  'auth_logo_url',
  'favicon_url',
  'deposit_bank_name',
  'deposit_account_holder',
  'deposit_iban',
  'support_url',
  'about_us',
  'faq_json',
];

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'GET') {
      throw new HttpError(405, 'Yalnızca GET isteği desteklenir.');
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('settings')
      .select('key, value')
      .in('key', PUBLIC_KEYS);

    if (error) throw new HttpError(500, 'Sistem ayarları alınamadı.');

    const map: Record<string, string> = {};
    for (const row of data ?? []) {
      map[String(row.key)] = String(row.value ?? '');
    }

    sendJson(res, 200, { settings: map });
  } catch (err) {
    handleError(res, err);
  }
}
