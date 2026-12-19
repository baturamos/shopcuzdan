import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { requireUser, verifyPassword } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson, toNumber } from '../_lib/http.js';

interface DepositBody {
  amount?: number | string;
  senderIban?: string;
  receiptUrl?: string;
}

interface UploadBody {
  dataUrl?: string;
  fileName?: string;
}

interface WithdrawBody {
  amount?: number | string;
  payPassword?: string;
}

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MIN_WITHDRAWAL = 50;
const MAX_DAILY_WITHDRAWALS = 5;

function getAction(req: VercelRequest): string {
  const raw = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  if (typeof raw === 'string' && raw.length > 0) {
    return raw;
  }
  const pathname = (req.url ?? '').split('?')[0];
  const segments = pathname.split('/').filter(Boolean);
  return segments[segments.length - 1] ?? '';
}

async function handleDeposit(req: VercelRequest, res: VercelResponse): Promise<void> {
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
}

async function handleUploadReceipt(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    throw new HttpError(405, 'Yalnızca POST isteği desteklenir.');
  }

  const user = await requireUser(req);
  const body = parseBody<UploadBody>(req);
  const dataUrl = body.dataUrl ?? '';

  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new HttpError(400, 'Geçerli bir görsel dosyası (JPG, PNG veya WEBP) seçin.');
  }

  const mime = match[1].toLowerCase();
  const ext = ALLOWED_MIMES[mime];
  if (!ext) {
    throw new HttpError(400, 'Yalnızca JPG, PNG veya WEBP formatları desteklenir.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    throw new HttpError(400, 'Makbuz görseli en fazla 4 MB olabilir.');
  }

  const filePath = `${user.id}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const supabase = getSupabase();

  const { error: uploadErr } = await supabase.storage
    .from('receipts')
    .upload(filePath, buffer, {
      contentType: mime,
      upsert: false,
    });

  if (uploadErr) {
    throw new HttpError(500, `Dekont yüklenemedi: ${uploadErr.message}`);
  }

  const { data: publicData } = supabase.storage.from('receipts').getPublicUrl(filePath);
  sendJson(res, 200, { url: publicData.publicUrl });
}

async function handleWithdraw(req: VercelRequest, res: VercelResponse): Promise<void> {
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
}

async function handleFundLogs(req: VercelRequest, res: VercelResponse): Promise<void> {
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
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    const action = getAction(req);

    if (action === 'deposit') {
      await handleDeposit(req, res);
      return;
    }

    if (action === 'upload-receipt') {
      await handleUploadReceipt(req, res);
      return;
    }

    if (action === 'withdraw') {
      await handleWithdraw(req, res);
      return;
    }

    if (action === 'fund-logs') {
      await handleFundLogs(req, res);
      return;
    }

    throw new HttpError(404, 'Bilinmeyen cüzdan işlemi.');
  } catch (err) {
    handleError(res, err);
  }
}
