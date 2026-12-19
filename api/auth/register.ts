import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import {
  USER_PUBLIC_COLUMNS,
  generateInviteCode,
  hashPassword,
  normalizeUser,
  signJwt,
} from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson } from '../_lib/http.js';

interface RegisterBody {
  username?: string;
  password?: string;
  payPassword?: string;
  inviteCode?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'POST') {
      throw new HttpError(405, 'Yalnızca POST isteği desteklenir.');
    }

    const body = parseBody<RegisterBody>(req);
    const username = (body.username ?? '').trim();
    const password = body.password ?? '';
    const payPassword = body.payPassword ?? '';
    const inviteCode = (body.inviteCode ?? '').trim().toUpperCase();

    if (username.length < 3 || username.length > 40) {
      throw new HttpError(400, 'Telefon numarası veya kullanıcı adı 3-40 karakter olmalıdır.');
    }
    if (password.length < 6) {
      throw new HttpError(400, 'Giriş şifresi en az 6 karakter olmalıdır.');
    }
    if (payPassword.length < 4) {
      throw new HttpError(400, 'Ödeme/çekim şifresi en az 4 karakter olmalıdır.');
    }

    const supabase = getSupabase();

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (existing) {
      throw new HttpError(409, 'Bu telefon numarası veya kullanıcı adı zaten kayıtlı.');
    }

    let invitedBy: string | null = null;
    if (inviteCode) {
      const { data: inviter } = await supabase
        .from('users')
        .select('invite_code')
        .eq('invite_code', inviteCode)
        .maybeSingle();
      if (inviter) {
        invitedBy = inviter.invite_code;
      } else {
        invitedBy = inviteCode;
      }
    }

    let myInviteCode = generateInviteCode();
    for (let i = 0; i < 5; i++) {
      const { data: dup } = await supabase
        .from('users')
        .select('id')
        .eq('invite_code', myInviteCode)
        .maybeSingle();
      if (!dup) break;
      myInviteCode = generateInviteCode();
    }

    const { data: created, error } = await supabase
      .from('users')
      .insert({
        username,
        password_hash: hashPassword(password),
        pay_password_hash: hashPassword(payPassword),
        invite_code: myInviteCode,
        invited_by: invitedBy,
        balance: 0,
        pending_balance: 0,
        reputation_score: 100,
        vip_level: 0,
        status: 'active',
      })
      .select(USER_PUBLIC_COLUMNS)
      .single();

    if (error || !created) {
      throw new HttpError(500, error?.message ?? 'Kayıt işlemi tamamlanamadı.');
    }

    const user = normalizeUser(created as unknown as Record<string, unknown>);
    const token = signJwt({ sub: user.id, username: user.username });

    sendJson(res, 201, { token, user });
  } catch (err) {
    handleError(res, err);
  }
}
