import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import {
  USER_PUBLIC_COLUMNS,
  normalizeUser,
  signJwt,
  verifyPassword,
} from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson } from '../_lib/http.js';

interface LoginBody {
  username?: string;
  password?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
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
  } catch (err) {
    handleError(res, err);
  }
}
