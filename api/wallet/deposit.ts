import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { requireUser } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson, toNumber } from '../_lib/http.js';

interface DepositBody {
  amount?: number | string;
  senderIban?: string;
  receiptUrl?: string;
}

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
        .eq('type', 'deposit')
        .order('created_at', { ascending: false });

      if (error) throw new HttpError(500, 'Yükleme kayıtları alınamadı.');

      const records = (data ?? []).map((r) => ({
        ...r,
        amount: Number(r.amount),
        fee: Number(r.fee ?? 0),
      }));

      sendJson(res, 200, { records });
      return;
    }

    if (req.method === 'POST') {
      const body = parseBody<DepositBody>(req);
      const amount = Number(toNumber(body.amount, 0).toFixed(2));
      const senderIban = (body.senderIban ?? '').trim().toUpperCase();
      const receiptUrl = (body.receiptUrl ?? '').trim();

      if (amount <= 0) {
        throw new HttpError(400, 'Lütfen geçerli bir yükleme tutarı girin.');
      }
      if (senderIban.length < 10) {
        throw new HttpError(400, 'Lütfen geçerli bir gönderen IBAN numarası girin.');
      }
      if (!receiptUrl) {
        throw new HttpError(400, 'Lütfen ödeme makbuzunun fotoğrafını yükleyin.');
      }

      const { data: created, error } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          type: 'deposit',
          amount,
          fee: 0,
          sender_iban: senderIban,
          receipt_url: receiptUrl,
          status: 'pending',
        })
        .select('*')
        .single();

      if (error || !created) {
        throw new HttpError(500, 'Yükleme talebi oluşturulamadı.');
      }

      sendJson(res, 201, {
        record: {
          ...created,
          amount: Number(created.amount),
          fee: Number(created.fee ?? 0),
        },
        message: 'Yükleme talebiniz alındı, onay bekliyor.',
      });
      return;
    }

    throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
  } catch (err) {
    handleError(res, err);
  }
}
