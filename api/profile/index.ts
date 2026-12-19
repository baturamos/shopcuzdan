import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import {
  USER_PUBLIC_COLUMNS,
  hashPassword,
  normalizeUser,
  requireUser,
  verifyPassword,
} from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson } from '../_lib/http.js';

interface ProfilePatchBody {
  action?: 'bank-bind' | 'address' | 'change-password' | 'change-pay-password';
  bankHolderName?: string;
  bankName?: string;
  bankIban?: string;
  shippingAddress?: string;
  currentPassword?: string;
  newPassword?: string;
  currentPayPassword?: string;
  newPayPassword?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    const user = await requireUser(req);
    const supabase = getSupabase();

    if (req.method === 'GET') {
      const { count: invitedCount } = await supabase
        .from('users')
        .select('id', { count: 'exact', head: true })
        .eq('invited_by', user.invite_code);

      sendJson(res, 200, {
        user,
        invitedCount: invitedCount ?? 0,
      });
      return;
    }

    if (req.method === 'PATCH') {
      const body = parseBody<ProfilePatchBody>(req);
      const action = body.action;

      if (action === 'bank-bind') {
        const bankHolderName = (body.bankHolderName ?? '').trim();
        const bankName = (body.bankName ?? '').trim();
        const bankIban = (body.bankIban ?? '').trim().toUpperCase();

        if (bankHolderName.length < 2) {
          throw new HttpError(400, 'Lütfen geçerli bir yatırımcı adı girin.');
        }
        if (bankName.length < 2) {
          throw new HttpError(400, 'Lütfen geçerli bir banka adı girin.');
        }
        if (bankIban.length < 10) {
          throw new HttpError(400, 'Lütfen geçerli bir hesap IBAN numarası girin.');
        }

        const { data: updated, error } = await supabase
          .from('users')
          .update({
            bank_holder_name: bankHolderName,
            bank_name: bankName,
            bank_iban: bankIban,
          })
          .eq('id', user.id)
          .select(USER_PUBLIC_COLUMNS)
          .single();

        if (error || !updated) throw new HttpError(500, 'Banka hesabı kaydedilemedi.');
        sendJson(res, 200, {
          user: normalizeUser(updated as unknown as Record<string, unknown>),
          message: 'Banka hesabınız başarıyla bağlandı.',
        });
        return;
      }

      if (action === 'address') {
        const shippingAddress = (body.shippingAddress ?? '').trim();
        if (shippingAddress.length < 5) {
          throw new HttpError(400, 'Lütfen eksiksiz bir gönderim adresi girin.');
        }

        const { data: updated, error } = await supabase
          .from('users')
          .update({ shipping_address: shippingAddress })
          .eq('id', user.id)
          .select(USER_PUBLIC_COLUMNS)
          .single();

        if (error || !updated) throw new HttpError(500, 'Gönderim adresi kaydedilemedi.');
        sendJson(res, 200, {
          user: normalizeUser(updated as unknown as Record<string, unknown>),
          message: 'Gönderim adresiniz güncellendi.',
        });
        return;
      }

      if (action === 'change-password') {
        const currentPassword = body.currentPassword ?? '';
        const newPassword = body.newPassword ?? '';

        if (newPassword.length < 6) {
          throw new HttpError(400, 'Yeni şifre en az 6 karakter olmalıdır.');
        }

        const { data: row } = await supabase
          .from('users')
          .select('password_hash')
          .eq('id', user.id)
          .single();

        if (!row || !verifyPassword(currentPassword, String(row.password_hash))) {
          throw new HttpError(401, 'Mevcut şifreniz hatalı.');
        }

        const { error } = await supabase
          .from('users')
          .update({ password_hash: hashPassword(newPassword) })
          .eq('id', user.id);

        if (error) throw new HttpError(500, 'Şifre güncellenemedi.');
        sendJson(res, 200, { success: true, message: 'Giriş şifreniz başarıyla değiştirildi.' });
        return;
      }

      if (action === 'change-pay-password') {
        const currentPayPassword = body.currentPayPassword ?? '';
        const newPayPassword = body.newPayPassword ?? '';

        if (newPayPassword.length < 4) {
          throw new HttpError(400, 'Yeni ödeme şifresi en az 4 karakter olmalıdır.');
        }

        const { data: row } = await supabase
          .from('users')
          .select('pay_password_hash')
          .eq('id', user.id)
          .single();

        if (!row || !verifyPassword(currentPayPassword, String(row.pay_password_hash))) {
          throw new HttpError(401, 'Mevcut ödeme şifreniz hatalı.');
        }

        const { error } = await supabase
          .from('users')
          .update({ pay_password_hash: hashPassword(newPayPassword) })
          .eq('id', user.id);

        if (error) throw new HttpError(500, 'Ödeme şifresi güncellenemedi.');
        sendJson(res, 200, { success: true, message: 'Ödeme şifreniz başarıyla değiştirildi.' });
        return;
      }

      throw new HttpError(400, 'Geçersiz profil güncelleme işlemi.');
    }

    throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
  } catch (err) {
    handleError(res, err);
  }
}
