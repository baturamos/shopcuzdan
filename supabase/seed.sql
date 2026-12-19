-- ============================================================================
-- ShopCüzdan - Başlangıç Ürünleri (16+ Ürün) ve Varsayılan Sistem Ayarları
-- ============================================================================

INSERT INTO public.settings (key, value) VALUES
  ('deposit_bank_name', 'Ziraat Bankası'),
  ('deposit_account_holder', 'ShopCüzdan Ticaret A.Ş.'),
  ('deposit_iban', 'TR45 0001 0012 3456 7890 1234 56'),
  ('support_url', 'https://wa.me/905550000000'),
  ('about_us', 'ShopCüzdan, mobil öncelikli alışveriş deneyimini şeffaf cüzdan ve sipariş yönetimiyle birleştiren yeni nesil e-ticaret platformudur. Seçkin teknoloji, aksesuar ve yaşam ürünlerini güvenli bakiye altyapısı, hızlı onay süreçleri ve 7/24 müşteri desteği ile kullanıcılarına sunar.'),
  ('faq_json', '[
    {"q":"Bakiye yükleme işlemi ne kadar sürede onaylanır?","a":"Yükleme talebiniz ve ödeme makbuzunuz finans ekibimiz tarafından incelendikten sonra genellikle 5-15 dakika içinde bakiyenize yansıtılır."},
    {"q":"Minimum para çekme tutarı ve günlük limit nedir?","a":"Minimum para çekme tutarı 50 TL olup güvenlik gereği günde en fazla 5 kez para çekme talebi oluşturabilirsiniz. Çekimler T+1 iş günü içinde kayıtlı banka hesabınıza aktarılır."},
    {"q":"Banka hesabımı nasıl bağlayabilirim?","a":"Kişisel Merkez sayfasında sağ üstteki menüden Banka kartı bağla ekranına girerek yatırımcı adı, banka adı ve IBAN bilgilerinizi güvenle kaydedebilirsiniz."},
    {"q":"Sipariş ödemesi nasıl yapılır?","a":"Sepetinizden veya ürün detayından sipariş oluşturduktan sonra Sipariş Geçmişi ekranındaki Öde butonuna dokunarak mevcut bakiyenizle anında ödeme yapabilirsiniz."},
    {"q":"Ödeme şifremi unutursam ne yapmalıyım?","a":"Ayarlar çekmesinden mevcut şifrenizle güncelleyebilir veya Müşteri Hizmetleri üzerinden kimlik doğrulaması ile sıfırlama talebinde bulunabilirsiniz."}
  ]')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- 16 Adet Gerçekçi E-Ticaret Ürünü
INSERT INTO public.products (title, image_url, price, old_price, category, is_active) VALUES
  (
    'Apple Watch Ultra 2 Titanyum Kasa 49mm Akıllı Saat',
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=800&q=80',
    19500.00,
    19862.00,
    'Akıllı Saat',
    TRUE
  ),
  (
    'Sony WH-1000XM5 Aktif Gürültü Engelleyici Kablosuz Kulaklık',
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    11450.00,
    12900.00,
    'Ses & Kulaklık',
    TRUE
  ),
  (
    'Fujifilm X-T5 Aynasız Dijital Fotoğraf Makinesi 18-55mm Kit',
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
    42900.00,
    46500.00,
    'Kamera',
    TRUE
  ),
  (
    'İtalyan Hakiki Deri Minimalist El ve Omuz Çantası',
    'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80',
    3850.00,
    4490.00,
    'Çanta & Aksesuar',
    TRUE
  ),
  (
    'iPad Air M2 11 inç 128GB Wi-Fi Uzay Grisi Tablet',
    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80',
    24750.00,
    26990.00,
    'Tablet & Bilgisayar',
    TRUE
  ),
  (
    'Marshall Acton III Bluetooth Ev Tipi Retro Hoparlör',
    'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80',
    10200.00,
    11500.00,
    'Ses & Kulaklık',
    TRUE
  ),
  (
    'Garmin Fenix 7 Pro Solar GPS Çoklu Spor Akıllı Saat',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    27400.00,
    29900.00,
    'Akıllı Saat',
    TRUE
  ),
  (
    'Bose QuietComfort Ultra Bluetooth Kulak İçi Kulaklık',
    'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
    8950.00,
    9800.00,
    'Fırsatlar',
    TRUE
  ),
  (
    'DeLonghi Magnifica Evo Tam Otomatik Espresso Kahve Makinesi',
    'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80',
    18600.00,
    21200.00,
    'Ev & Yaşam',
    TRUE
  ),
  (
    'Dyson V15 Detect Absolute Kablosuz Dikey Süpürge',
    'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=800&q=80',
    29900.00,
    33400.00,
    'Ev & Yaşam',
    TRUE
  ),
  (
    'Urban Classic Su Geçirmez Akıllı Laptop Sırt Çantası 16"',
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    1100.00,
    1450.00,
    'Grup Alımı',
    TRUE
  ),
  (
    'MacBook Air M3 13.6 inç 16GB RAM 256GB SSD Dizüstü Bilgisayar',
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    45800.00,
    49999.00,
    'Tablet & Bilgisayar',
    TRUE
  ),
  (
    'Keychron K2 Pro QMK/VIA Kablosuz Mekanik Klavye',
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    4250.00,
    4890.00,
    'Fırsatlar',
    TRUE
  ),
  (
    'Ray-Ban Wayfarer Polarize UV400 Klasik Güneş Gözlüğü',
    'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
    5400.00,
    6250.00,
    'Çanta & Aksesuar',
    TRUE
  ),
  (
    'Nike Air Max Pulse Günlük Spor Ayakkabı - Antrasit',
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    4950.00,
    5690.00,
    'Grup Alımı',
    TRUE
  ),
  (
    'GoPro HERO13 Black 5.3K Su Geçirmez Aksiyon Kamerası',
    'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
    16400.00,
    18100.00,
    'Kamera',
    TRUE
  ),
  (
    'Logitech MX Master 3S Sessiz Kablosuz Ergonomik Mouse',
    'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80',
    3690.00,
    4150.00,
    'Fırsatlar',
    TRUE
  ),
  (
    'Ember Temperature Control 2 Akıllı Isıtmalı Kupa 295ml',
    'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80',
    4600.00,
    5200.00,
    'Grup Alımı',
    TRUE
  );
