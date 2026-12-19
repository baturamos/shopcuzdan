import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { requireUser, verifyPassword } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson, toNumber } from '../_lib/http.js';

interface WithdrawBody {
  amount?: number | string;
  payPassword?: string;
}

const MIN_WITHDRAWAL = 50;
const MAX_DAILY_WITHDRAWALS = 5;

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    const user = await requireUser(req);
    const supabase = getSupabase();

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .eq('type', 'withdraw')
        .order('created_at', { ascending: false });

      if (error) throw new HttpError(500, 'Para çekme kayıtları alınamadı.');

      const records = (data ?? []).map((r) => ({
        ...r,
        amount: Number(r.amount),
        fee: Number(r.fee ?? 0),
      }));

      sendJson(res, 200, { records });
      return;
    }

    if (req.method === 'POST') {
      const body = parseBody<WithdrawBody>(req);
      const amount = Number(toNumber(body.amount, 0).toFixed(2));
      const payPassword = body.payPassword ?? '';

      if (!user.bank_iban || !user.bank_name || !user.bank_holder_name) {
        throw new HttpError(400, 'Para çekmeden önce lütfen banka hesabınızı bağlayın.');
      }
      if (amount < MIN_WITHDRAWAL) {
        throw new HttpError(400, `Minimum para çekme tutarı ${MIN_WITHDRAWAL} TL'dir.`);
      }
      if (!payPassword) {
        throw new HttpError(400, 'Para çekme şifresi zorunludur.');
      }

      const { data: userAuthRow } = await supabase
        .from('users')
        .select('pay_password_hash, balance, pending_balance')
        .eq('id', user.id)
        .single();

      if (!userAuthRow || !verifyPassword(payPassword, String(userAuthRow.pay_password_hash))) {
        throw new HttpError(401, 'Para çekme şifresi hatalı.');
      }

      const currentBalance = Number(userAuthRow.balance ?? 0);
      const currentPending = Number(userAuthRow.pending_balance ?? 0);

      if (amount > currentBalance) {
        throw new HttpError(400, 'Yetersiz bakiye.');
      }

      // Check daily withdrawal limit (last 24h / current UTC day)
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const { count: todayCount, error: countErr } = await supabase
        .from('transactions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('type', 'withdraw')
        .gte('created_at', startOfDay.toISOString());

      if (countErr) throw new HttpError(500, 'Günlük çekim limiti kontrol edilemedi.');
      if ((todayCount ?? 0) >= MAX_DAILY_WITHDRAWALS) {
        throw new HttpError(400, 'Güvenlik gereği günde en fazla 5 kez para çekebilirsiniz.');
      }

      const nextBalance = Number((currentBalance - amount).toFixed(2));
      const nextPending = Number((currentPending + amount).toFixed(2));

      const { error: balErr } = await supabase
        .from('users')
        .update({
          balance: nextBalance,
          pending_balance: nextPending,
        })
        .eq('id', user.id);

      if (balErr) throw new HttpError(500, 'Bakiye güncellenemedi.');

      const bankSnapshot = {
        bank_holder_name: user.bank_holder_name,
        bank_name: user.bank_name,
        bank_iban: user.bank_iban,
      };

      const { data: created, error: txErr } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          type: 'withdraw',
          amount,
          fee: 0,
          bank_snapshot_json: bankSnapshot,
          status: 'pending',
        })
        .select('*')
        .single();

      if (txErr || !created) {
        // Rollback user balance
        await supabase
          .from('users')
          .update({ balance: currentBalance, pending_balance: currentPending })
          .eq('id', user.id);
        throw new HttpError(500, 'Para çekme talebi oluşturulamadı.');
      }

      await supabase.from('fund_logs').insert({
        user_id: user.id,
        change_amount: -amount,
        balance_after: nextBalance,
        description: `Para çekme talebi (${user.bank_name})`,
      });

      sendJson(res, 201, {
        record: {
          ...created,
          amount: Number(created.amount),
          fee: Number(created.fee ?? 0),
        },
        newBalance: nextBalance,
        newPendingBalance: nextPending,
        message: 'Para çekme talebiniz oluşturuldu.',
      });
      return;
    }

    throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
  } catch (err) {
    handleError(res, err);
  }
}
