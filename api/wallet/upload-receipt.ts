import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { requireUser } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson } from '../_lib/http.js';

interface UploadBody {
  dataUrl?: string;
  fileName?: string;
}

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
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
  } catch (err) {
    handleError(res, err);
  }
}
