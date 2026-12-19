import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { USER_PUBLIC_COLUMNS, normalizeUser, requireAdmin } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson, toNumber } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    requireAdmin(req);
    const resource = typeof req.query.resource === 'string' ? req.query.resource : '';
    const supabase = getSupabase();

    // 1. DASHBOARD METRICS
    if (resource === 'dashboard') {
      if (req.method !== 'GET') throw new HttpError(405, 'Yalnızca GET desteklenir.');

      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const dayIso = startOfDay.toISOString();

      const [
        usersRes,
        ordersRes,
        pendingDepositsRes,
        pendingWithdrawsRes,
        todayOrdersRes,
        todayDepositsRes,
      ] = await Promise.all([
        supabase.from('users').select('id', { count: 'exact', head: true }),
        supabase.from('orders').select('id', { count: 'exact', head: true }),
        supabase
          .from('transactions')
          .select('id', { count: 'exact', head: true })
          .eq('type', 'deposit')
          .eq('status', 'pending'),
        supabase
          .from('transactions')
          .select('id', { count: 'exact', head: true })
          .eq('type', 'withdraw')
          .eq('status', 'pending'),
        supabase
          .from('orders')
          .select('total_price')
          .eq('status', 'completed')
          .gte('created_at', dayIso),
        supabase
          .from('transactions')
          .select('amount')
          .eq('type', 'deposit')
          .eq('status', 'approved')
          .gte('created_at', dayIso),
      ]);

      const dailyOrderSum = (todayOrdersRes.data ?? []).reduce(
        (acc, row) => acc + Number(row.total_price ?? 0),
        0
      );
      const dailyDepositSum = (todayDepositsRes.data ?? []).reduce(
        (acc, row) => acc + Number(row.amount ?? 0),
        0
      );

      sendJson(res, 200, {
        totalUsers: usersRes.count ?? 0,
        totalOrders: ordersRes.count ?? 0,
        pendingDeposits: pendingDepositsRes.count ?? 0,
        pendingWithdrawals: pendingWithdrawsRes.count ?? 0,
        dailyVolume: Number((dailyOrderSum + dailyDepositSum).toFixed(2)),
      });
      return;
    }

    // 2. PRODUCT MANAGEMENT
    if (resource === 'products') {
      if (req.method === 'GET') {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw new HttpError(500, 'Ürünler listelenemedi.');
        sendJson(res, 200, {
          products: (data ?? []).map((p) => ({
            ...p,
            price: Number(p.price),
            old_price: p.old_price !== null ? Number(p.old_price) : null,
          })),
        });
        return;
      }

      if (req.method === 'POST') {
        const body = parseBody<{
          title?: string;
          image_url?: string;
          price?: number;
          old_price?: number | null;
          category?: string;
          is_active?: boolean;
        }>(req);

        const title = (body.title ?? '').trim();
        const image_url = (body.image_url ?? '').trim();
        const price = Number(toNumber(body.price, -1).toFixed(2));
        const old_price =
          body.old_price !== undefined && body.old_price !== null && String(body.old_price) !== ''
            ? Number(toNumber(body.old_price, 0).toFixed(2))
            : null;
        const category = (body.category ?? 'Genel').trim() || 'Genel';
        const is_active = body.is_active !== false;

        if (!title || !image_url || price < 0) {
          throw new HttpError(400, 'Ürün başlığı, görsel URL ve geçerli fiyat zorunludur.');
        }

        const { data, error } = await supabase
          .from('products')
          .insert({ title, image_url, price, old_price, category, is_active })
          .select('*')
          .single();

        if (error || !data) throw new HttpError(500, 'Ürün eklenemedi.');
        sendJson(res, 201, {
          product: {
            ...data,
            price: Number(data.price),
            old_price: data.old_price !== null ? Number(data.old_price) : null,
          },
        });
        return;
      }

      if (req.method === 'PATCH') {
        const body = parseBody<{
          id?: string;
          title?: string;
          image_url?: string;
          price?: number;
          old_price?: number | null;
          category?: string;
          is_active?: boolean;
        }>(req);

        if (!body.id) throw new HttpError(400, 'Ürün kimliği (id) zorunludur.');

        const updates: Record<string, unknown> = {};
        if (body.title !== undefined) updates.title = body.title.trim();
        if (body.image_url !== undefined) updates.image_url = body.image_url.trim();
        if (body.price !== undefined) updates.price = Number(toNumber(body.price, 0).toFixed(2));
        if (body.old_price !== undefined) {
          updates.old_price =
            body.old_price === null || String(body.old_price) === ''
              ? null
              : Number(toNumber(body.old_price, 0).toFixed(2));
        }
        if (body.category !== undefined) updates.category = body.category.trim() || 'Genel';
        if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

        const { data, error } = await supabase
          .from('products')
          .update(updates)
          .eq('id', body.id)
          .select('*')
          .single();

        if (error || !data) throw new HttpError(500, 'Ürün güncellenemedi.');
        sendJson(res, 200, {
          product: {
            ...data,
            price: Number(data.price),
            old_price: data.old_price !== null ? Number(data.old_price) : null,
          },
        });
        return;
      }

      if (req.method === 'DELETE') {
        const id = typeof req.query.id === 'string' ? req.query.id : '';
        if (!id) throw new HttpError(400, 'Silinecek ürün kimliği belirtilmelidir.');

        const { error } = await supabase.from('products').delete().eq('id', id);
        if (error) {
          throw new HttpError(
            400,
            'Sipariş geçmişinde yer alan ürünler silinemez; bunun yerine ürünü pasife alabilirsiniz.'
          );
        }
        sendJson(res, 200, { success: true });
        return;
      }

      throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
    }

    // 3. ORDER MANAGEMENT
    if (resource === 'orders') {
      if (req.method === 'GET') {
        const { data, error } = await supabase
          .from('orders')
          .select('*, users(id, username), products(id, title, image_url, price)')
          .order('created_at', { ascending: false })
          .limit(200);

        if (error) throw new HttpError(500, 'Siparişler listelenemedi.');

        const orders = (data ?? []).map((row) => {
          const usr = Array.isArray(row.users) ? row.users[0] : row.users;
          const prod = Array.isArray(row.products) ? row.products[0] : row.products;
          return {
            id: row.id,
            order_no: row.order_no,
            user_id: row.user_id,
            product_id: row.product_id,
            quantity: Number(row.quantity),
            original_price: Number(row.original_price),
            discount_amount: Number(row.discount_amount),
            total_price: Number(row.total_price),
            shipping_fee: Number(row.shipping_fee),
            status: row.status,
            created_at: row.created_at,
            username: usr ? String(usr.username) : '-',
            product: prod
              ? {
                  id: prod.id,
                  title: prod.title,
                  image_url: prod.image_url,
                  price: Number(prod.price),
                }
              : null,
          };
        });

        sendJson(res, 200, { orders });
        return;
      }

      if (req.method === 'PATCH') {
        const body = parseBody<{ id?: string; status?: string }>(req);
        const allowed = ['pending', 'completed', 'repurchase', 'cancelled'];
        if (!body.id || !body.status || !allowed.includes(body.status)) {
          throw new HttpError(400, 'Geçersiz sipariş durumu.');
        }

        const { error } = await supabase
          .from('orders')
          .update({ status: body.status })
          .eq('id', body.id);

        if (error) throw new HttpError(500, 'Sipariş durumu güncellenemedi.');
        sendJson(res, 200, { success: true });
        return;
      }

      throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
    }

    // 4. USER MANAGEMENT
    if (resource === 'users') {
      if (req.method === 'GET') {
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
        let query = supabase
          .from('users')
          .select(USER_PUBLIC_COLUMNS)
          .order('created_at', { ascending: false })
          .limit(200);

        if (search) {
          query = query.or(`username.ilike.%${search}%,invite_code.ilike.%${search}%`);
        }

        const { data, error } = await query;
        if (error) throw new HttpError(500, 'Üyeler listelenemedi.');

        sendJson(res, 200, {
          users: (data ?? []).map((u) => normalizeUser(u as unknown as Record<string, unknown>)),
        });
        return;
      }

      if (req.method === 'PATCH') {
        const body = parseBody<{
          id?: string;
          balance?: number;
          vip_level?: number;
          reputation_score?: number;
          status?: 'active' | 'passive';
        }>(req);

        if (!body.id) throw new HttpError(400, 'Kullanıcı kimliği zorunludur.');

        const { data: current } = await supabase
          .from('users')
          .select(USER_PUBLIC_COLUMNS)
          .eq('id', body.id)
          .maybeSingle();

        if (!current) throw new HttpError(404, 'Kullanıcı bulunamadı.');

        const updates: Record<string, unknown> = {};
        let balanceDelta = 0;

        if (body.balance !== undefined) {
          const nextBal = Number(toNumber(body.balance, Number(current.balance)).toFixed(2));
          if (nextBal < 0) throw new HttpError(400, 'Bakiye sıfırdan küçük olamaz.');
          balanceDelta = Number((nextBal - Number(current.balance)).toFixed(2));
          updates.balance = nextBal;
        }
        if (body.vip_level !== undefined) {
          updates.vip_level = Math.max(0, Math.floor(toNumber(body.vip_level, 0)));
        }
        if (body.reputation_score !== undefined) {
          updates.reputation_score = Math.max(0, Math.floor(toNumber(body.reputation_score, 100)));
        }
        if (body.status === 'active' || body.status === 'passive') {
          updates.status = body.status;
        }

        const { data: updated, error } = await supabase
          .from('users')
          .update(updates)
          .eq('id', body.id)
          .select(USER_PUBLIC_COLUMNS)
          .single();

        if (error || !updated) throw new HttpError(500, 'Üye güncellenemedi.');

        if (balanceDelta !== 0) {
          await supabase.from('fund_logs').insert({
            user_id: body.id,
            change_amount: balanceDelta,
            balance_after: Number(updated.balance),
            description: 'Yönetici bakiye düzenlemesi',
          });
        }

        sendJson(res, 200, {
          user: normalizeUser(updated as unknown as Record<string, unknown>),
        });
        return;
      }

      throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
    }

    // 5. FINANCIAL APPROVALS (DEPOSITS & WITHDRAWALS)
    if (resource === 'transactions') {
      if (req.method === 'GET') {
        const type = typeof req.query.type === 'string' ? req.query.type : 'all';
        let query = supabase
          .from('transactions')
          .select('*, users(id, username, bank_holder_name, bank_name, bank_iban)')
          .order('created_at', { ascending: false })
          .limit(200);

        if (type === 'deposit' || type === 'withdraw') {
          query = query.eq('type', type);
        }

        const { data, error } = await query;
        if (error) throw new HttpError(500, 'Finansal işlemler listelenemedi.');

        const transactions = (data ?? []).map((row) => {
          const usr = Array.isArray(row.users) ? row.users[0] : row.users;
          return {
            ...row,
            amount: Number(row.amount),
            fee: Number(row.fee ?? 0),
            username: usr ? String(usr.username) : '-',
            user_bank: usr
              ? {
                  bank_holder_name: usr.bank_holder_name,
                  bank_name: usr.bank_name,
                  bank_iban: usr.bank_iban,
                }
              : null,
          };
        });

        sendJson(res, 200, { transactions });
        return;
      }

      if (req.method === 'PATCH') {
        const body = parseBody<{ id?: string; action?: 'approve' | 'reject' }>(req);
        if (!body.id || (body.action !== 'approve' && body.action !== 'reject')) {
          throw new HttpError(400, 'Geçersiz onay işlemi.');
        }

        const { data: tx } = await supabase
          .from('transactions')
          .select('*')
          .eq('id', body.id)
          .maybeSingle();

        if (!tx) throw new HttpError(404, 'İşlem kaydı bulunamadı.');
        if (tx.status !== 'pending') {
          throw new HttpError(400, 'Bu işlem zaten sonuçlandırılmış.');
        }

        const amount = Number(tx.amount);
        const { data: usr } = await supabase
          .from('users')
          .select('id, balance, pending_balance')
          .eq('id', tx.user_id)
          .single();

        if (!usr) throw new HttpError(404, 'İlgili kullanıcı bulunamadı.');

        const curBalance = Number(usr.balance ?? 0);
        const curPending = Number(usr.pending_balance ?? 0);

        if (tx.type === 'deposit') {
          if (body.action === 'approve') {
            const nextBalance = Number((curBalance + amount).toFixed(2));
            const { error: uErr } = await supabase
              .from('users')
              .update({ balance: nextBalance })
              .eq('id', usr.id);
            if (uErr) throw new HttpError(500, 'Kullanıcı bakiyesi artırılamadı.');

            const { error: tErr } = await supabase
              .from('transactions')
              .update({ status: 'approved' })
              .eq('id', tx.id);
            if (tErr) throw new HttpError(500, 'İşlem durumu güncellenemedi.');

            await supabase.from('fund_logs').insert({
              user_id: usr.id,
              change_amount: amount,
              balance_after: nextBalance,
              description: 'Bakiye yükleme onayı',
            });
          } else {
            const { error: tErr } = await supabase
              .from('transactions')
              .update({ status: 'rejected' })
              .eq('id', tx.id);
            if (tErr) throw new HttpError(500, 'İşlem reddedilemedi.');
          }
        } else {
          // withdraw
          const nextPending = Number(Math.max(0, curPending - amount).toFixed(2));
          if (body.action === 'approve') {
            await supabase
              .from('users')
              .update({ pending_balance: nextPending })
              .eq('id', usr.id);

            const { error: tErr } = await supabase
              .from('transactions')
              .update({ status: 'approved' })
              .eq('id', tx.id);
            if (tErr) throw new HttpError(500, 'Çekim talebi onaylanamadı.');
          } else {
            const nextBalance = Number((curBalance + amount).toFixed(2));
            const { error: uErr } = await supabase
              .from('users')
              .update({
                balance: nextBalance,
                pending_balance: nextPending,
              })
              .eq('id', usr.id);
            if (uErr) throw new HttpError(500, 'İade işlemi yapılamadı.');

            const { error: tErr } = await supabase
              .from('transactions')
              .update({ status: 'rejected' })
              .eq('id', tx.id);
            if (tErr) throw new HttpError(500, 'Çekim talebi reddedilemedi.');

            await supabase.from('fund_logs').insert({
              user_id: usr.id,
              change_amount: amount,
              balance_after: nextBalance,
              description: 'Para çekme talebi reddedildi (bakiye iadesi)',
            });
          }
        }

        sendJson(res, 200, { success: true });
        return;
      }

      throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
    }

    // 6. SYSTEM SETTINGS
    if (resource === 'settings') {
      if (req.method === 'GET') {
        const { data, error } = await supabase.from('settings').select('key, value');
        if (error) throw new HttpError(500, 'Ayarlar alınamadı.');
        const settings: Record<string, string> = {};
        for (const row of data ?? []) {
          settings[String(row.key)] = String(row.value ?? '');
        }
        sendJson(res, 200, { settings });
        return;
      }

      if (req.method === 'PUT') {
        const body = parseBody<{ settings?: Record<string, string> }>(req);
        const entries = Object.entries(body.settings ?? {});
        if (entries.length === 0) {
          throw new HttpError(400, 'Güncellenecek ayar bulunamadı.');
        }

        const rows = entries.map(([key, value]) => ({
          key,
          value: String(value ?? ''),
        }));

        const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' });
        if (error) throw new HttpError(500, 'Sistem ayarları kaydedilemedi.');

        sendJson(res, 200, { success: true, message: 'Sistem ayarları güncellendi.' });
        return;
      }

      throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
    }

    throw new HttpError(404, 'Bilinmeyen yönetici kaynağı.');
  } catch (err) {
    handleError(res, err);
  }
}
