import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { generateOrderNo, requireUser } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson, toNumber } from '../_lib/http.js';

interface CreateOrderBody {
  productId?: string;
  quantity?: number;
  fromCart?: boolean;
}

interface UpdateOrderBody {
  orderId?: string;
  action?: 'pay' | 'cancel';
}

function mapOrder(row: Record<string, unknown>) {
  const rawProduct = row.products;
  const prod = Array.isArray(rawProduct) ? rawProduct[0] : rawProduct;
  return {
    id: String(row.id),
    order_no: String(row.order_no),
    user_id: String(row.user_id),
    product_id: String(row.product_id),
    quantity: Number(row.quantity),
    original_price: Number(row.original_price),
    discount_amount: Number(row.discount_amount),
    total_price: Number(row.total_price),
    shipping_fee: Number(row.shipping_fee),
    status: String(row.status),
    created_at: String(row.created_at),
    product: prod
      ? {
          id: String((prod as Record<string, unknown>).id),
          title: String((prod as Record<string, unknown>).title),
          image_url: String((prod as Record<string, unknown>).image_url),
          price: Number((prod as Record<string, unknown>).price),
          old_price:
            (prod as Record<string, unknown>).old_price !== null
              ? Number((prod as Record<string, unknown>).old_price)
              : null,
        }
      : null,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    const user = await requireUser(req);
    const supabase = getSupabase();

    if (req.method === 'GET') {
      const id = typeof req.query.id === 'string' ? req.query.id : undefined;
      if (id) {
        const { data, error } = await supabase
          .from('orders')
          .select('*, products(id, title, image_url, price, old_price)')
          .eq('id', id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw new HttpError(500, 'Sipariş detayı yüklenemedi.');
        if (!data) throw new HttpError(404, 'Sipariş bulunamadı.');

        sendJson(res, 200, {
          order: mapOrder(data as unknown as Record<string, unknown>),
          balance: user.balance,
        });
        return;
      }

      const status = typeof req.query.status === 'string' ? req.query.status : 'all';
      let query = supabase
        .from('orders')
        .select('*, products(id, title, image_url, price, old_price)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw new HttpError(500, 'Sipariş geçmişi alınamadı.');

      sendJson(res, 200, {
        orders: (data ?? []).map((r) => mapOrder(r as unknown as Record<string, unknown>)),
      });
      return;
    }

    if (req.method === 'POST') {
      const body = parseBody<CreateOrderBody>(req);

      if (body.fromCart) {
        const { data: cartRows, error: cartErr } = await supabase
          .from('cart_items')
          .select('id, product_id, quantity, products(id, price, old_price, is_active)')
          .eq('user_id', user.id);

        if (cartErr) throw new HttpError(500, 'Sepet okunamadı.');
        if (!cartRows || cartRows.length === 0) {
          throw new HttpError(400, 'Sepetinizde ürün bulunmuyor.');
        }

        const inserts = [];
        for (const row of cartRows) {
          const prod = Array.isArray(row.products) ? row.products[0] : row.products;
          if (!prod || !prod.is_active) continue;
          const qty = Number(row.quantity);
          const unitPrice = Number(prod.price);
          const unitOld = prod.old_price !== null ? Math.max(Number(prod.old_price), unitPrice) : unitPrice;
          const originalPrice = Number((unitOld * qty).toFixed(2));
          const totalPrice = Number((unitPrice * qty).toFixed(2));
          const discountAmount = Number(Math.max(0, originalPrice - totalPrice).toFixed(2));

          inserts.push({
            order_no: generateOrderNo(),
            user_id: user.id,
            product_id: row.product_id,
            quantity: qty,
            original_price: originalPrice,
            discount_amount: discountAmount,
            total_price: totalPrice,
            shipping_fee: 0,
            status: 'pending',
          });
        }

        if (inserts.length === 0) {
          throw new HttpError(400, 'Sepetinizdeki ürünler artık satışta değil.');
        }

        const { data: createdOrders, error: orderErr } = await supabase
          .from('orders')
          .insert(inserts)
          .select('*, products(id, title, image_url, price, old_price)');

        if (orderErr || !createdOrders) {
          throw new HttpError(500, 'Siparişler oluşturulamadı.');
        }

        await supabase.from('cart_items').delete().eq('user_id', user.id);

        sendJson(res, 201, {
          orders: createdOrders.map((r) => mapOrder(r as unknown as Record<string, unknown>)),
        });
        return;
      }

      const productId = body.productId;
      const quantity = Math.max(1, Math.min(99, Math.floor(toNumber(body.quantity, 1))));
      if (!productId) {
        throw new HttpError(400, 'Ürün seçilmelidir.');
      }

      const { data: prod, error: prodErr } = await supabase
        .from('products')
        .select('id, price, old_price, is_active')
        .eq('id', productId)
        .maybeSingle();

      if (prodErr || !prod || !prod.is_active) {
        throw new HttpError(404, 'Ürün bulunamadı veya aktif değil.');
      }

      const unitPrice = Number(prod.price);
      const unitOld = prod.old_price !== null ? Math.max(Number(prod.old_price), unitPrice) : unitPrice;
      const originalPrice = Number((unitOld * quantity).toFixed(2));
      const totalPrice = Number((unitPrice * quantity).toFixed(2));
      const discountAmount = Number(Math.max(0, originalPrice - totalPrice).toFixed(2));

      const { data: created, error: createErr } = await supabase
        .from('orders')
        .insert({
          order_no: generateOrderNo(),
          user_id: user.id,
          product_id: prod.id,
          quantity,
          original_price: originalPrice,
          discount_amount: discountAmount,
          total_price: totalPrice,
          shipping_fee: 0,
          status: 'pending',
        })
        .select('*, products(id, title, image_url, price, old_price)')
        .single();

      if (createErr || !created) {
        throw new HttpError(500, 'Sipariş oluşturulamadı.');
      }

      sendJson(res, 201, { order: mapOrder(created as unknown as Record<string, unknown>) });
      return;
    }

    if (req.method === 'PATCH') {
      const body = parseBody<UpdateOrderBody>(req);
      const orderId = body.orderId;
      const action = body.action;

      if (!orderId || (action !== 'pay' && action !== 'cancel')) {
        throw new HttpError(400, 'Geçersiz sipariş işlemi.');
      }

      if (action === 'cancel') {
        const { data: order } = await supabase
          .from('orders')
          .select('id, status')
          .eq('id', orderId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (!order) throw new HttpError(404, 'Sipariş bulunamadı.');
        if (order.status !== 'pending' && order.status !== 'repurchase') {
          throw new HttpError(400, 'Yalnızca bekleyen siparişler iptal edilebilir.');
        }

        const { error: cancelErr } = await supabase
          .from('orders')
          .update({ status: 'cancelled' })
          .eq('id', orderId)
          .eq('user_id', user.id);

        if (cancelErr) throw new HttpError(500, 'Sipariş iptal edilemedi.');
        sendJson(res, 200, { success: true, message: 'Sipariş iptal edildi.' });
        return;
      }

      // action === 'pay'
      const { data: rpcData, error: rpcErr } = await supabase.rpc('pay_order_atomic', {
        p_order_id: orderId,
        p_user_id: user.id,
      });

      if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
        sendJson(res, 200, {
          success: true,
          message: 'Satın alma başarılı',
          newBalance: Number(rpcData[0].new_balance),
        });
        return;
      }

      if (rpcErr) {
        const msg = rpcErr.message || '';
        if (msg.includes('INSUFFICIENT_BALANCE')) {
          throw new HttpError(400, 'Yetersiz bakiye. Lütfen önce bakiye yükleyin.');
        }
        if (msg.includes('ORDER_NOT_FOUND')) {
          throw new HttpError(404, 'Sipariş bulunamadı.');
        }
        if (msg.includes('ORDER_NOT_PAYABLE')) {
          throw new HttpError(400, 'Bu sipariş zaten ödenmiş veya iptal edilmiş.');
        }
      }

      // Fallback if RPC function is not deployed yet
      const { data: order } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!order) throw new HttpError(404, 'Sipariş bulunamadı.');
      if (order.status !== 'pending' && order.status !== 'repurchase') {
        throw new HttpError(400, 'Bu sipariş ödenebilir durumda değil.');
      }

      const totalPrice = Number(order.total_price);
      if (user.balance < totalPrice) {
        throw new HttpError(400, 'Yetersiz bakiye. Lütfen önce bakiye yükleyin.');
      }

      const nextBalance = Number((user.balance - totalPrice).toFixed(2));
      const { error: balErr } = await supabase
        .from('users')
        .update({ balance: nextBalance })
        .eq('id', user.id);
      if (balErr) throw new HttpError(500, 'Bakiye güncellenemedi.');

      const { error: statusErr } = await supabase
        .from('orders')
        .update({ status: 'completed' })
        .eq('id', orderId);
      if (statusErr) throw new HttpError(500, 'Sipariş durumu güncellenemedi.');

      await supabase.from('fund_logs').insert({
        user_id: user.id,
        change_amount: -totalPrice,
        balance_after: nextBalance,
        description: `Sipariş ödemesi (${order.order_no})`,
      });

      sendJson(res, 200, {
        success: true,
        message: 'Satın alma başarılı',
        newBalance: nextBalance,
      });
      return;
    }

    throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
  } catch (err) {
    handleError(res, err);
  }
}
