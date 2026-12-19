import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { HttpError, handleError, handlePreflight, sendJson, toNumber } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'GET') {
      throw new HttpError(405, 'Yalnızca GET isteği desteklenir.');
    }

    const supabase = getSupabase();
    const id = typeof req.query.id === 'string' ? req.query.id : undefined;

    if (id) {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw new HttpError(500, 'Ürün yüklenemedi.');
      if (!data) throw new HttpError(404, 'Ürün bulunamadı.');

      sendJson(res, 200, {
        product: {
          ...data,
          description: String(data.description ?? ''),
          sort_order: Number(data.sort_order ?? 0),
          price: Number(data.price),
          old_price: data.old_price !== null ? Number(data.old_price) : null,
        },
      });
      return;
    }

    const offset = Math.max(0, Math.floor(toNumber(req.query.offset, 0)));
    const limit = Math.min(50, Math.max(1, Math.floor(toNumber(req.query.limit, 8))));
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    let query = supabase
      .from('products')
      .select('*', { count: 'exact' })
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (category && category !== 'Tümü') {
      query = query.eq('category', category);
    }
    if (search) {
      query = query.ilike('title', `%${search}%`);
    }

    const { data, count, error } = await query.range(offset, offset + limit - 1);

    if (error) {
      throw new HttpError(500, 'SUPABASE HATA: ' + error.message);
    }

    const items = (data ?? []).map((p) => ({
      ...p,
      description: String(p.description ?? ''),
      sort_order: Number(p.sort_order ?? 0),
      price: Number(p.price),
      old_price: p.old_price !== null ? Number(p.old_price) : null,
    }));

    const total = count ?? items.length;
    sendJson(res, 200, {
      items,
      total,
      hasMore: offset + items.length < total,
    });
  } catch (err) {
    handleError(res, err);
  }
}

