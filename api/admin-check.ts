import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyAdminPassword } from './_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson } from './_lib/http.js';

interface AdminCheckBody {
  password?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'POST') {
      throw new HttpError(405, 'Yalnızca POST isteği desteklenir.');
    }

    const headerVal = req.headers['x-admin-password'];
    const headerPass = Array.isArray(headerVal) ? headerVal[0] : headerVal;
    const body = parseBody<AdminCheckBody>(req);
    const candidate = body.password ?? headerPass;

    if (!process.env.ADMIN_PASSWORD) {
      throw new HttpError(500, 'Sunucuda ADMIN_PASSWORD ortam değişkeni tanımlı değil.');
    }

    if (!verifyAdminPassword(candidate)) {
      throw new HttpError(401, 'Yönetici şifresi hatalı.');
    }

    sendJson(res, 200, { ok: true });
  } catch (err) {
    handleError(res, err);
  }
}
