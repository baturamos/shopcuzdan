-- ============================================================================
-- ShopCüzdan - Supabase PostgreSQL Veritabanı Şeması
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. KULLANICILAR (users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'vip', 'moderator', 'admin')),
  password_hash TEXT NOT NULL,
  pay_password_hash TEXT NOT NULL,
  balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  pending_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  reputation_score INTEGER NOT NULL DEFAULT 100,
  vip_level INTEGER NOT NULL DEFAULT 0,
  invite_code TEXT NOT NULL UNIQUE,
  invited_by TEXT,
  bank_holder_name TEXT,
  bank_name TEXT,
  bank_iban TEXT,
  shipping_address TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'passive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ÜRÜNLER (products)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  price NUMERIC(14, 2) NOT NULL CHECK (price >= 0),
  old_price NUMERIC(14, 2) CHECK (old_price IS NULL OR old_price >= 0),
  category TEXT NOT NULL DEFAULT 'Genel',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SEPET ÖĞELERİ (cart_items)
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- 4. SİPARİŞLER (orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  original_price NUMERIC(14, 2) NOT NULL CHECK (original_price >= 0),
  discount_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  total_price NUMERIC(14, 2) NOT NULL CHECK (total_price >= 0),
  shipping_fee NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (shipping_fee >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'repurchase', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. FİNANSAL İŞLEMLER - YÜKLEME & ÇEKİM (transactions)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('deposit', 'withdraw')),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  fee NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (fee >= 0),
  sender_iban TEXT,
  receipt_url TEXT,
  bank_snapshot_json JSONB,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. FON / ÜCRET KAYITLARI (fund_logs)
CREATE TABLE IF NOT EXISTS public.fund_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  change_amount NUMERIC(14, 2) NOT NULL,
  balance_after NUMERIC(14, 2) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. SİSTEM AYARLARI (settings)
CREATE TABLE IF NOT EXISTS public.settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- ============================================================================
-- İNDEKSLER
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_products_active_created ON public.products (is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_active_sort ON public.products (is_active, sort_order ASC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users (phone);
CREATE INDEX IF NOT EXISTS idx_cart_items_user ON public.cart_items (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_user_status ON public.orders (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_type ON public.transactions (user_id, type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fund_logs_user_created ON public.fund_logs (user_id, created_at DESC);

-- ============================================================================
-- SUPABASE STORAGE: DEKONT BUCKET (receipts)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('receipts', 'receipts', TRUE)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public read receipts'
  ) THEN
    CREATE POLICY "Public read receipts"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'receipts');
  END IF;
END $$;

-- ============================================================================
-- SUPABASE STORAGE: MEDYA BUCKET (Logo, Favicon ve Ürün Görselleri)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public read media'
  ) THEN
    CREATE POLICY "Public read media"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'media');
  END IF;
END $$;

-- ============================================================================
-- ATOMİK FİNANSAL İŞLEM FONKSİYONLARI (RPC)
-- ============================================================================

-- Sipariş Ödeme (Bakiyeden düş, fund_logs kaydı aç, siparişi completed yap)
CREATE OR REPLACE FUNCTION public.pay_order_atomic(p_order_id UUID, p_user_id UUID)
RETURNS TABLE (new_balance NUMERIC, paid_amount NUMERIC, order_no TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_user public.users%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.orders
  WHERE id = p_order_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;

  IF v_order.status NOT IN ('pending', 'repurchase') THEN
    RAISE EXCEPTION 'ORDER_NOT_PAYABLE';
  END IF;

  SELECT * INTO v_user FROM public.users
  WHERE id = p_user_id
  FOR UPDATE;

  IF v_user.status <> 'active' THEN
    RAISE EXCEPTION 'USER_INACTIVE';
  END IF;

  IF v_user.balance < v_order.total_price THEN
    RAISE EXCEPTION 'INSUFFICIENT_BALANCE';
  END IF;

  UPDATE public.users
  SET balance = balance - v_order.total_price
  WHERE id = p_user_id
  RETURNING balance INTO new_balance;

  UPDATE public.orders
  SET status = 'completed'
  WHERE id = p_order_id;

  INSERT INTO public.fund_logs (user_id, change_amount, balance_after, description)
  VALUES (
    p_user_id,
    -v_order.total_price,
    new_balance,
    'Sipariş ödemesi (' || v_order.order_no || ')'
  );

  paid_amount := v_order.total_price;
  order_no := v_order.order_no;
  RETURN NEXT;
END;
$$;
