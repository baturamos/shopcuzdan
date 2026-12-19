import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase } from '../_lib/supabase.js';
import { USER_PUBLIC_COLUMNS, normalizeUser, requireAdmin, type UserRole } from '../_lib/auth.js';
import { HttpError, handleError, handlePreflight, parseBody, sendJson, toNumber } from '../_lib/http.js';

const ALLOWED_UPLOAD_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'image/gif': 'gif',
};

const VALID_ROLES: UserRole[] = ['user', 'vip', 'moderator', 'admin'];

function getResource(req: VercelRequest): string {
  const raw = Array.isArray(req.query.resource) ? req.query.resource[0] : req.query.resource;
  if (typeof raw === 'string' && raw.length > 0) {
    return raw;
  }
  const pathname = (req.url ?? '').split('?')[0];
  const segments = pathname.split('/').filter(Boolean);
  return segments[segments.length - 1] ?? '';
}

function normalizeProduct(row: Record<string, unknown>) {
  return {
    ...row,
    description: row.description ? String(row.description) : '',
    sort_order: Number(row.sort_order ?? 0),
    price: Number(row.price ?? 0),
    old_price: row.old_price !== null && row.old_price !== undefined ? Number(row.old_price) : null,
    is_active: Boolean(row.is_active),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflight(req, res)) return;

  try {
    requireAdmin(req);
    const resource = getResource(req);
    const supabase = getSupabase();

    // 0. MEDIA UPLOAD (Logos, Favicons, Product Images -> Supabase Storage 'media')
    if (resource === 'upload') {
      if (req.method !== 'POST') throw new HttpError(405, 'Yalnızca POST desteklenir.');

      const body = parseBody<{
        dataUrl?: string;
        folder?: 'logos' | 'products' | 'branding';
        fileName?: string;
      }>(req);

      const dataUrl = body.dataUrl ?? '';
      const folder =
        body.folder === 'products'
          ? 'products'
          : body.folder === 'branding'
            ? 'logos'
            : 'logos';

      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
      if (!match) {
        throw new HttpError(400, 'Geçerli bir görsel dosyası (PNG, JPG, WEBP, SVG veya ICO) seçin.');
      }

      const mime = match[1].toLowerCase();
      const ext = ALLOWED_UPLOAD_MIMES[mime];
      if (!ext) {
        throw new HttpError(400, 'Desteklenmeyen dosya formatı. PNG, JPG, WEBP, SVG veya ICO kullanın.');
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 4 * 1024 * 1024) {
        throw new HttpError(400, 'Görsel boyutu en fazla 4 MB olabilir.');
      }

      const filePath = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('media')
        .upload(filePath, buffer, {
          contentType: mime,
          upsert: false,
        });

      if (uploadErr) {
        throw new HttpError(
          500,
          `Görsel Supabase Storage'a yüklenemedi (${uploadErr.message}). 'media' bucket'ının oluşturulduğundan emin olun.`
        );
      }

      const { data: publicData } = supabase.storage.from('media').getPublicUrl(filePath);
      sendJson(res, 200, { url: publicData.publicUrl, path: filePath });
      return;
    }

    // 1. DASHBOARD METRICS
    if (resource === 'dashboard') {
      if (req.method !== 'GET') throw new HttpError(405, 'Yalnızca GET desteklenir.');

      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const dayIso = startOfDay.toISOString();

      const [
        usersRes,
        ordersRes,
        productsRes,
        activeProductsRes,
        pendingDepositsRes,
        pendingWithdrawsRes,
        todayOrdersRes,
        todayDepositsRes,
      ] = await Promise.all([
        supabase.from('users').select('id', { count: 'exact', head: true }),
        supabase.from('orders').select('id', { count: 'exact', head: true }),
        supabase.from('products').select('id', { count: 'exact', head: true }),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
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
        totalProducts: productsRes.count ?? 0,
        activeProducts: activeProductsRes.count ?? 0,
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
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false });

        if (error) throw new HttpError(500, 'Ürünler listelenemedi.');
        sendJson(res, 200, {
          products: (data ?? []).map((p) => normalizeProduct(p as unknown as Record<string, unknown>)),
        });
        return;
      }

      if (req.method === 'POST') {
        const body = parseBody<{
          title?: string;
          description?: string;
          image_url?: string;
          price?: number;
          old_price?: number | null;
          category?: string;
          sort_order?: number;
          is_active?: boolean;
        }>(req);

        const title = (body.title ?? '').trim();
        const description = (body.description ?? '').trim();
        const image_url = (body.image_url ?? '').trim();
        const price = Number(toNumber(body.price, -1).toFixed(2));
        const old_price =
          body.old_price !== undefined && body.old_price !== null && String(body.old_price) !== ''
            ? Number(toNumber(body.old_price, 0).toFixed(2))
            : null;
        const category = (body.category ?? 'Genel').trim() || 'Genel';
        const sort_order = Math.floor(toNumber(body.sort_order, 0));
        const is_active = body.is_active !== false;

        if (!title || !image_url || price < 0) {
          throw new HttpError(400, 'Ürün başlığı, görsel ve geçerli fiyat zorunludur.');
        }

        const { data, error } = await supabase
          .from('products')
          .insert({
            title,
            description,
            image_url,
            price,
            old_price,
            category,
            sort_order,
            is_active,
          })
          .select('*')
          .single();

        if (error || !data) throw new HttpError(500, error?.message || 'Ürün eklenemedi.');
        sendJson(res, 201, {
          product: normalizeProduct(data as unknown as Record<string, unknown>),
        });
        return;
      }

      if (req.method === 'PATCH') {
        const body = parseBody<{
          id?: string;
          title?: string;
          description?: string;
          image_url?: string;
          price?: number;
          old_price?: number | null;
          category?: string;
          sort_order?: number;
          is_active?: boolean;
        }>(req);

        if (!body.id) throw new HttpError(400, 'Ürün kimliği (id) zorunludur.');

        const updates: Record<string, unknown> = {};
        if (body.title !== undefined) updates.title = body.title.trim();
        if (body.description !== undefined) updates.description = body.description.trim();
        if (body.image_url !== undefined) updates.image_url = body.image_url.trim();
        if (body.price !== undefined) {
          const nextPrice = Number(toNumber(body.price, -1).toFixed(2));
          if (nextPrice < 0) throw new HttpError(400, 'Fiyat sıfırdan küçük olamaz.');
          updates.price = nextPrice;
        }
        if (body.old_price !== undefined) {
          updates.old_price =
            body.old_price === null || String(body.old_price) === ''
              ? null
              : Number(toNumber(body.old_price, 0).toFixed(2));
        }
        if (body.category !== undefined) updates.category = body.category.trim() || 'Genel';
        if (body.sort_order !== undefined) {
          updates.sort_order = Math.floor(toNumber(body.sort_order, 0));
        }
        if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

        const { data, error } = await supabase
          .from('products')
          .update(updates)
          .eq('id', body.id)
          .select('*')
          .single();

        if (error || !data) throw new HttpError(500, error?.message || 'Ürün güncellenemedi.');
        sendJson(res, 200, {
          product: normalizeProduct(data as unknown as Record<string, unknown>),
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

    // 4. USER MANAGEMENT (Search by ID/Name/Email/Phone + Full Edit + Dual Balance Modes + Fund Log)
    if (resource === 'users') {
      if (req.method === 'GET') {
        const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
        const { data, error } = await supabase
          .from('users')
          .select(USER_PUBLIC_COLUMNS)
          .order('created_at', { ascending: false })
          .limit(500);

        if (error) throw new HttpError(500, 'Üyeler listelenemedi.');

        let list = (data ?? []).map((u) => normalizeUser(u as unknown as Record<string, unknown>));

        if (search) {
          list = list.filter((u) => {
            const fullName = `${u.first_name} ${u.last_name}`.trim().toLowerCase();
            return (
              u.id.toLowerCase().includes(search) ||
              u.username.toLowerCase().includes(search) ||
              fullName.includes(search) ||
              u.email.toLowerCase().includes(search) ||
              u.phone.toLowerCase().includes(search) ||
              u.invite_code.toLowerCase().includes(search)
            );
          });
        }

        sendJson(res, 200, { users: list });
        return;
      }

      if (req.method === 'PATCH') {
        const body = parseBody<{
          id?: string;
          username?: string;
          first_name?: string;
          last_name?: string;
          email?: string;
          phone?: string;
          role?: UserRole;
          balance?: number;
          balanceMode?: 'none' | 'set' | 'adjust';
          balanceValue?: number | string;
          balanceNote?: string;
          vip_level?: number;
          reputation_score?: number;
          status?: 'active' | 'passive';
          bank_holder_name?: string | null;
          bank_name?: string | null;
          bank_iban?: string | null;
          shipping_address?: string | null;
        }>(req);

        if (!body.id) throw new HttpError(400, 'Kullanıcı kimliği zorunludur.');

        const { data: current } = await supabase
          .from('users')
          .select(USER_PUBLIC_COLUMNS)
          .eq('id', body.id)
          .maybeSingle();

        if (!current) throw new HttpError(404, 'Kullanıcı bulunamadı.');

        const updates: Record<string, unknown> = {};

        if (body.username !== undefined) {
          const nextUsername = body.username.trim();
          if (nextUsername.length < 3 || nextUsername.length > 40) {
            throw new HttpError(400, 'Kullanıcı adı 3-40 karakter olmalıdır.');
          }
          if (nextUsername !== current.username) {
            const { data: dup } = await supabase
              .from('users')
              .select('id')
              .eq('username', nextUsername)
              .neq('id', body.id)
              .maybeSingle();
            if (dup) throw new HttpError(409, 'Bu kullanıcı adı başka bir üye tarafından kullanılıyor.');
            updates.username = nextUsername;
          }
        }

        if (body.first_name !== undefined) updates.first_name = body.first_name.trim();
        if (body.last_name !== undefined) updates.last_name = body.last_name.trim();
        if (body.email !== undefined) updates.email = body.email.trim();
        if (body.phone !== undefined) updates.phone = body.phone.trim();
        if (body.role !== undefined && VALID_ROLES.includes(body.role)) {
          updates.role = body.role;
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
        if (body.bank_holder_name !== undefined) {
          updates.bank_holder_name = body.bank_holder_name ? body.bank_holder_name.trim() : null;
        }
        if (body.bank_name !== undefined) {
          updates.bank_name = body.bank_name ? body.bank_name.trim() : null;
        }
        if (body.bank_iban !== undefined) {
          updates.bank_iban = body.bank_iban ? body.bank_iban.trim().toUpperCase() : null;
        }
        if (body.shipping_address !== undefined) {
          updates.shipping_address = body.shipping_address ? body.shipping_address.trim() : null;
        }

        const currentBalance = Number(current.balance ?? 0);
        let balanceDelta = 0;
        let nextBalance = currentBalance;
        let appliedMode: 'none' | 'set' | 'adjust' = 'none';

        if (body.balanceMode === 'set' && body.balanceValue !== undefined && String(body.balanceValue).trim() !== '') {
          const target = Number(toNumber(body.balanceValue, NaN).toFixed(2));
          if (!Number.isFinite(target) || target < 0) {
            throw new HttpError(400, 'Hedef bakiye geçerli ve sıfırdan büyük veya eşit olmalıdır.');
          }
          nextBalance = target;
          balanceDelta = Number((nextBalance - currentBalance).toFixed(2));
          if (balanceDelta !== 0) {
            updates.balance = nextBalance;
            appliedMode = 'set';
          }
        } else if (
          body.balanceMode === 'adjust' &&
          body.balanceValue !== undefined &&
          String(body.balanceValue).trim() !== ''
        ) {
          const delta = Number(toNumber(body.balanceValue, NaN).toFixed(2));
          if (!Number.isFinite(delta) || delta === 0) {
            throw new HttpError(400, 'Ekleme/çıkarma tutarı sıfırdan farklı geçerli bir sayı olmalıdır.');
          }
          nextBalance = Number((currentBalance + delta).toFixed(2));
          if (nextBalance < 0) {
            throw new HttpError(400, 'Bu işlem sonucunda bakiye sıfırın altına düşemez.');
          }
          balanceDelta = delta;
          updates.balance = nextBalance;
          appliedMode = 'adjust';
        } else if (body.balanceMode === undefined && body.balance !== undefined) {
          const target = Number(toNumber(body.balance, currentBalance).toFixed(2));
          if (target < 0) throw new HttpError(400, 'Bakiye sıfırdan küçük olamaz.');
          nextBalance = target;
          balanceDelta = Number((nextBalance - currentBalance).toFixed(2));
          if (balanceDelta !== 0) {
            updates.balance = nextBalance;
            appliedMode = 'set';
          }
        }

        let updatedRow = current;
        if (Object.keys(updates).length > 0) {
          const { data: updated, error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', body.id)
            .select(USER_PUBLIC_COLUMNS)
            .single();

          if (error || !updated) throw new HttpError(500, error?.message || 'Üye güncellenemedi.');
          updatedRow = updated;
        }

        if (balanceDelta !== 0) {
          const customNote = (body.balanceNote ?? '').trim();
          const modeLabel =
            appliedMode === 'set'
              ? 'Bakiye Ayarı'
              : balanceDelta > 0
                ? 'Bakiye Ekleme'
                : 'Bakiye Düşme';
          const description = customNote
            ? `Yönetici (${modeLabel}): ${customNote}`
            : `Yönetici (${modeLabel})`;

          const { error: logErr } = await supabase.from('fund_logs').insert({
            user_id: body.id,
            change_amount: balanceDelta,
            balance_after: Number(updatedRow.balance),
            description,
          });
          if (logErr) {
            throw new HttpError(500, 'Bakiye güncellendi ancak işlem geçmişi (fund_logs) kaydedilemedi.');
          }
        }

        sendJson(res, 200, {
          user: normalizeUser(updatedRow as unknown as Record<string, unknown>),
          balanceChanged: balanceDelta !== 0,
          balanceDelta,
        });
        return;
      }

      throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
    }

    // 4B. USER FUND LOGS (Admin audit view for a selected user)
    if (resource === 'user-logs') {
      if (req.method !== 'GET') throw new HttpError(405, 'Yalnızca GET desteklenir.');
      const userId = typeof req.query.userId === 'string' ? req.query.userId.trim() : '';
      if (!userId) throw new HttpError(400, 'Kullanıcı kimliği (userId) zorunludur.');

      const { data, error } = await supabase
        .from('fund_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw new HttpError(500, 'Üye işlem geçmişi alınamadı.');

      sendJson(res, 200, {
        logs: (data ?? []).map((row) => ({
          ...row,
          change_amount: Number(row.change_amount),
          balance_after: Number(row.balance_after),
        })),
      });
      return;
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

    // 6. SYSTEM & BRANDING SETTINGS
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
          key: key.trim(),
          value: String(value ?? '').trim(),
        }));

        const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' });
        if (error) throw new HttpError(500, 'Sistem ayarları kaydedilemedi.');

        sendJson(res, 200, { success: true, message: 'Sistem ve marka ayarları güncellendi.' });
        return;
      }

      throw new HttpError(405, 'Desteklenmeyen HTTP metodu.');
    }

    throw new HttpError(404, 'Bilinmeyen yönetici kaynağı.');
  } catch (err) {
    handleError(res, err);
  }
}
