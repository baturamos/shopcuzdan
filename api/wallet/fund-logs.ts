import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { requireUser } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, sendJson } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'GET') {
      throw new HttpError(405, 'Yalnızca GET isteği desteklenir.');
    }

    const user = await requireUser(req);
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from('fund_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw new HttpError(500, 'Ücret kayıtları alınamadı.');

    const logs = (data ?? []).map((row) => ({
      ...row,
      change_amount: Number(row.change_amount),
      balance_after: Number(row.balance_after),
    }));

    sendJson(res, 200, { logs });
  } catch (err) {
    handleError(res, err);
  }
}
