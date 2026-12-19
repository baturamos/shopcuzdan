import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import {
  USER_PUBLIC_COLUMNS,
  generateInviteCode,
  hashPassword,
  normalizeUser,
  requireUser,
  signJwt,
  verifyPassword,
} from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson } from '../_lib/http.js';

interface RegisterBody {
  username?: string;
  password?: string;
  payPassword?: string;
  inviteCode?: string;
}

interface LoginBody {
  username?: string;
  password?: string;
}

function getAction(req: VercelRequest): string {
  const raw = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  if (typeof raw === 'string' && raw.length > 0) {
    return raw;
  }
  const pathname = (req.url ?? '').split('?')[0];
  const segments = pathname.split('/').filter(Boolean);
  return segments[segments.length - 1] ?? '';
}

async function handleRegister(req: VercelRequest, res: VercelResponse): Promise<void> {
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
}

async function handleLogin(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    throw new HttpError(405, 'Yalnızca POST isteği desteklenir.');
  }

  const body = parseBody<LoginBody>(req);
  const username = (body.username ?? '').trim();
  const password = body.password ?? '';

  if (!username || !password) {
    throw new HttpError(400, 'Kullanıcı adı ve şifre zorunludur.');
  }

  const supabase = getSupabase();
  const { data: row, error } = await supabase
    .from('users')
    .select(`${USER_PUBLIC_COLUMNS}, password_hash`)
    .eq('username', username)
    .maybeSingle();

  if (error) {
    throw new HttpError(500, 'Giriş doğrulanamadı.');
  }

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    throw new HttpError(401, 'Kullanıcı adı veya şifre hatalı.');
  }

  if (row.status !== 'active') {
    throw new HttpError(403, 'Hesabınız pasif durumdadır. Müşteri hizmetleriyle iletişime geçin.');
  }

  const user = normalizeUser(row as unknown as Record<string, unknown>);
  const token = signJwt({ sub: user.id, username: user.username });

  sendJson(res, 200, { token, user });
}

async function handleMe(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    throw new HttpError(405, 'Yalnızca GET isteği desteklenir.');
  }
  const user = await requireUser(req);
  sendJson(res, 200, { user });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    const action = getAction(req);

    if (action === 'register') {
      await handleRegister(req, res);
      return;
    }

    if (action === 'login') {
      await handleLogin(req, res);
      return;
    }

    if (action === 'me') {
      await handleMe(req, res);
      return;
    }

    throw new HttpError(404, 'Bilinmeyen kimlik doğrulama işlemi.');
  } catch (err) {
    handleError(res, err);
  }
}
