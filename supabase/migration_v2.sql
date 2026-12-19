-- ============================================================================
-- ShopCüzdan - v2 Kapsamlı Admin Paneli & Site Ayarları Migrasyonu
-- Bu SQL kodunu Supabase SQL Editor üzerinde güvenle çalıştırabilirsiniz.
-- Mevcut verileri, auth, cüzdan, yatırma ve çekme yapısını bozmaz (idempotent).
-- ============================================================================

-- 1. ÜRÜNLER TABLOSUNA AÇIKLAMA VE SIRALAMA ALANLARI EKLE
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_products_active_sort
  ON public.products (is_active, sort_order ASC, created_at DESC);

-- 2. KULLANICILAR TABLOSUNA PROFİL VE ROL ALANLARI EKLE
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS first_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_role_check'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_role_check
      CHECK (role IN ('user', 'vip', 'moderator', 'admin'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users (phone);

-- 3. MARKA, LOGO VE SITE AYARLARI VARSAYILAN KAYITLARI
INSERT INTO public.settings (key, value) VALUES
  ('site_name', 'ShopCüzdan'),
  ('site_tagline', 'Güvenli Alışveriş & Şeffaf Bakiye Yönetimi'),
  ('header_logo_url', ''),
  ('auth_logo_url', ''),
  ('favicon_url', '')
ON CONFLICT (key) DO NOTHING;

-- 4. SUPABASE STORAGE: MEDYA BUCKET (Logo, Favicon ve Ürün Görselleri)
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
