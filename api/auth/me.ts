import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, sendJson } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'GET') {
      throw new HttpError(405, 'Yalnızca GET isteği desteklenir.');
    }
    const user = await requireUser(req);
    sendJson(res, 200, { user });
  } catch (err) {
    handleError(res, err);
  }
}
