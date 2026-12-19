import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { requireUser } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson, toNumber } from '../_lib/http.js';

interface CartPostBody {
  productId?: string;
  quantity?: number;
}

interface CartPatchBody {
  itemId?: string;
  quantity?: number;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    const user = await requireUser(req);
    const supabase = getSupabase();

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('cart_items')
        .select('id, product_id, quantity, created_at, products(id, title, image_url, price, old_price, category, is_active)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw new HttpError(500, 'Sepet bilgileri alınamadı.');

      const items = (data ?? [])
        .filter((row) => row.products)
        .map((row) => {
          const prod = Array.isArray(row.products) ? row.products[0] : row.products;
          return {
            id: row.id,
            product_id: row.product_id,
            quantity: Number(row.quantity),
            created_at: row.created_at,
            product: {
              ...prod,
              price: Number(prod.price),
              old_price: prod.old_price !== null ? Number(prod.old_price) : null,
            },
          };
        });

      const totalAmount = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      sendJson(res, 200, { items, totalAmount });
      return;
    }

    if (req.method === 'POST') {
      const body = parseBody<CartPostBody>(req);
      const productId = body.productId;
      const quantity = Math.max(1, Math.min(99, Math.floor(toNumber(body.quantity, 1))));

      if (!productId) {
        throw new HttpError(400, 'Ürün seçilmelidir.');
      }

      const { data: product } = await supabase
        .from('products')
        .select('id, is_active')
        .eq('id', productId)
        .maybeSingle();

      if (!product || !product.is_active) {
        throw new HttpError(404, 'Ürün satışta değil veya bulunamadı.');
      }

      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .maybeSingle();

      if (existing) {
        const nextQty = Math.min(99, Number(existing.quantity) + quantity);
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: nextQty })
          .eq('id', existing.id);
        if (error) throw new HttpError(500, 'Sepet güncellenemedi.');
      } else {
        const { error } = await supabase.from('cart_items').insert({
          user_id: user.id,
          product_id: productId,
          quantity,
        });
        if (error) throw new HttpError(500, 'Ürün sepete eklenemedi.');
      }

      sendJson(res, 200, { success: true, message: 'Ürün sepete eklendi.' });
      return;
    }

    if (req.method === 'PATCH') {
      const body = parseBody<CartPatchBody>(req);
      const itemId = body.itemId;
      const quantity = Math.floor(toNumber(body.quantity, 0));

      if (!itemId) {
        throw new HttpError(400, 'Sepet öğesi belirtilmelidir.');
      }

      if (quantity <= 0) {
        const { error } = await supabase
          .from('cart_items')
          .delete()
          .eq('id', itemId)
          .eq('user_id', user.id);
        if (error) throw new HttpError(500, 'Ürün sepetten kaldırılamadı.');
      } else {
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: Math.min(99, quantity) })
          .eq('id', itemId)
          .eq('user_id', user.id);
        if (error) throw new HttpError(500, 'Miktar güncellenemedi.');
      }

      sendJson(res, 200, { success: true });
      return;
    }

    if (req.method === 'DELETE') {
      const itemId = typeof req.query.itemId === 'string' ? req.query.itemId : undefined;
      if (itemId) {
        const { error } = await supabase
          .from('cart_items')
          .delete()
          .eq('id', itemId)
          .eq('user_id', user.id);
        if (error) throw new HttpError(500, 'Ürün silinemedi.');
      } else {
        const { error } = await supabase.from('cart_items').delete().eq('user_id', user.id);
        if (error) throw new HttpError(500, 'Sepet temizlenemedi.');
      }
      sendJson(res, 200, { success: true });
      return;
    }

    throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
  } catch (err) {
    handleError(res, err);
  }
}
