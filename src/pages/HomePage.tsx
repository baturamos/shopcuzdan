import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  Crown,
  Users,
  Flame,
  Gift,
  X,
  Check,
  Loader2,
  Sparkles,
  Search,
  Star,
  Truck,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Eye,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { ProductModal } from '../components/ProductModal';
import { BRAND_NAME } from '../config/brand';
import type { Product } from '../types';
import { apiRequest } from '../utils/api';
import { formatTL } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PAGE_SIZE = 10;
const LANGUAGES = ['Türkçe', 'English', 'Deutsch'];
const CATEGORY_TABS = ['Tümü', 'Fırsatlar', 'Grup Alımı', 'Elektronik', 'Moda', 'Ev & Yaşam'];

export const HomePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [language, setLanguage] = useState('Türkçe');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';

  const { user, settings } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const siteName = settings.site_name?.trim() || BRAND_NAME;

  const fetchProducts = useCallback(
    async (offset: number, append: boolean, category: string, search: string) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const params = new URLSearchParams({
          offset: String(offset),
          limit: String(PAGE_SIZE),
        });
        if (category) params.set('category', category);
        if (search) params.set('search', search);
        const res = await apiRequest<{ items: Product[]; hasMore: boolean }>(
          `/api/products?${params.toString()}`,
          { auth: false }
        );
        setProducts((prev) => (append ? [...prev, ...res.items] : res.items));
        setHasMore(res.hasMore);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ürünler yüklenemedi.', 'error');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    setMobileSearch(searchQuery);
    void fetchProducts(0, false, activeCategory, searchQuery);
  }, [fetchProducts, activeCategory, searchQuery]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    void fetchProducts(products.length, true, activeCategory, searchQuery);
  };

  const handleMobileSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = mobileSearch.trim();
    if (q) setSearchParams({ search: q });
    else setSearchParams({});
  };

  const quickActions = [
    {
      label: 'Süper Fırsatlar',
      sub: 'Günün seçkin indirimleri',
      icon: Flame,
      bg: 'bg-gradient-to-br from-[#FF6000] to-[#FF8500] text-white shadow-[0_6px_16px_rgba(255,96,0,0.3)]',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Fırsatlar' ? '' : 'Fırsatlar')),
      active: activeCategory === 'Fırsatlar',
    },
    {
      label: 'Grup Alımı',
      sub: 'Birlikte avantajlı fiyatlar',
      icon: Users,
      bg: 'bg-gradient-to-br from-[#0096C7] to-[#00B4D8] text-white shadow-[0_6px_16px_rgba(0,150,199,0.28)]',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Grup Alımı' ? '' : 'Grup Alımı')),
      active: activeCategory === 'Grup Alımı',
    },
    {
      label: 'VIP Premium',
      sub: 'Özel seviye ayrıcalıkları',
      icon: Crown,
      bg: 'bg-gradient-to-br from-[#7B2CBF] to-[#9D4EDD] text-white shadow-[0_6px_16px_rgba(123,44,191,0.28)]',
      onClick: () => setVipModalOpen(true),
    },
    {
      label: 'Davet Et Kazan',
      sub: 'Arkadaş bonusu kazan',
      icon: Gift,
      bg: 'bg-gradient-to-br from-[#059669] to-[#10B981] text-white shadow-[0_6px_16px_rgba(5,150,105,0.28)]',
      onClick: () => navigate(user ? '/invite' : '/login'),
    },
  ];

  return (
    <AppShell showBottomNav>
      {/* Mobil Üst Bar (Sadece Logo) */}
      <header className="md:hidden sticky top-0 z-20 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="px-4 h-14 flex items-center justify-between">
          <BrandLogo size="sm" variant="header" />

          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              className="flex items-center gap-1 text-xs font-bold text-neutral-700 bg-neutral-100 px-3 py-1.5 rounded-xl"
            >
              <span>{language}</span>
              <ChevronDown className="w-3.5 h-3.5 text-neutral-500" />
            </button>

            {langMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setLangMenuOpen(false)} />
                <div className="absolute right-0 mt-1.5 w-32 bg-white rounded-2xl shadow-xl border border-neutral-200 py-1.5 z-20">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setLanguage(lang);
                        setLangMenuOpen(false);
                        showToast(`Dil seçimi: ${lang}`, 'default');
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-semibold text-neutral-800 hover:bg-orange-50 flex items-center justify-between"
                    >
                      <span>{lang}</span>
                      {language === lang && <Check className="w-3.5 h-3.5 text-[#FF6000]" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <form onSubmit={handleMobileSearch} className="px-3.5 pb-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={mobileSearch}
              onChange={(e) => setMobileSearch(e.target.value)}
              placeholder="Ürün, kategori veya marka ara..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-neutral-100 border border-neutral-200 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#FF6000] focus:bg-white transition"
            />
          </div>
        </form>
        <div className="hb-rainbow-bar" />
      </header>

      <main className="px-3.5 md:px-0 pt-4 md:pt-7 space-y-7">
        {/* Kategori Şeridi */}
        <nav className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {CATEGORY_TABS.map((cat) => {
            const isAll = cat === 'Tümü';
            const isActive = isAll ? activeCategory === '' : activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(isAll ? '' : cat)}
                className={`px-5 h-10 rounded-full text-xs font-extrabold whitespace-nowrap transition-all duration-200 shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FF6000] to-[#FF7A00] text-white shadow-[0_6px_18px_-4px_rgba(255,96,0,0.55)] scale-[1.02]'
                    : 'bg-white text-neutral-700 border border-neutral-200/90 hover:border-[#FF6000] hover:text-[#FF6000] hover:shadow-xs'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>

        {/* Ultra-Premium Lüks Hero Vitrin */}
        <section className="relative overflow-hidden rounded-[28px] bg-[#111216] text-white p-6 sm:p-9 lg:p-12 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)] border border-white/10">
          {/* Animasyonlu Arka Plan Işıkları */}
          <div className="pointer-events-none absolute -top-28 -right-20 w-[420px] h-[420px] rounded-full bg-[#FF6000]/35 blur-[100px] animate-float-slow" />
          <div className="pointer-events-none absolute -bottom-32 left-1/4 w-[360px] h-[360px] rounded-full bg-[#FF922B]/20 blur-[90px] animate-float-reverse" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide text-orange-200">
                <span className="w-2 h-2 rounded-full bg-[#FF6000] animate-pulse" />
                <span>GÜNÜN SEÇKİN KOLEKSİYONU &amp; VIP FIRSATLAR</span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-black tracking-tight leading-[1.12]">
                Premium alışveriş,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6000] via-[#FF922B] to-[#FFD166]">
                  anında cüzdan ayrıcalığı.
                </span>
              </h1>

              <p className="text-xs sm:text-sm lg:text-[15px] text-neutral-300 leading-relaxed max-w-xl font-medium">
                {siteName} ile özenle seçilmiş fırsatları keşfedin. Hızlı teslimat, şeffaf bakiye yönetimi ve VIP seviye avantajlarıyla alışverişi bir üst seviyeye taşıyın.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveCategory('Fırsatlar')}
                  className="btn-luxury h-12 px-7 rounded-2xl bg-gradient-to-r from-[#FF6000] to-[#FF7A00] text-white text-xs sm:text-sm font-extrabold shadow-[0_12px_28px_-8px_rgba(255,96,0,0.65)] flex items-center gap-2"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  Fırsatları Keşfet
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setVipModalOpen(true)}
                  className="h-12 px-6 rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 text-white text-xs sm:text-sm font-bold transition flex items-center gap-2"
                >
                  <Crown className="w-4 h-4 text-amber-400" />
                  VIP Ayrıcalıkları
                </button>
              </div>
            </div>

            {/* Sağ Cam Efektli Cüzdan / Güven Kartı */}
            <div className="lg:col-span-5 flex lg:justify-end">
              {user ? (
                <div className="w-full max-w-md rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 p-6 shadow-2xl space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-300">
                      Dijital Cüzdan
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FF6000]/25 border border-[#FF6000]/40 text-orange-200 text-[11px] font-extrabold">
                      VIP {user.vip_level ?? 0}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400 font-medium">Kullanılabilir Bakiye</p>
                    <p className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-white mt-1">
                      {formatTL(user.balance)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('/deposit')}
                      className="btn-luxury h-11 rounded-xl bg-white text-[#141519] hover:bg-orange-50 text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      Bakiye Yükle
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#FF6000]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/orders')}
                      className="h-11 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition"
                    >
                      Siparişlerim
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-md rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 p-6 shadow-2xl space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-[#FF6000] text-white flex items-center justify-center shadow-lg">
                      <ShieldCheck className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">Hemen Üye Ol &amp; Başla</p>
                      <p className="text-xs text-neutral-300">Özel indirimler ve cüzdan avantajı</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="btn-luxury w-full h-11 rounded-xl bg-white text-[#141519] hover:bg-orange-50 text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    Giriş Yap / Üye Ol
                    <ArrowUpRight className="w-4 h-4 text-[#FF6000]" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Hızlı Aksiyon Kartları */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`group luxury-card rounded-2xl p-4 sm:p-5 flex items-center gap-4 text-left ${
                  item.active ? '!border-[#FF6000] ring-2 ring-[#FF6000]/20 bg-orange-50/40' : ''
                }`}
              >
                <span
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${item.bg}`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-xs sm:text-sm font-extrabold text-neutral-900 block truncate group-hover:text-[#FF6000] transition-colors">
                    {item.label}
                  </span>
                  <span className="text-[11px] sm:text-xs text-neutral-500 block truncate mt-0.5">
                    {item.sub}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-300 group-hover:text-[#FF6000] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 hidden sm:block" />
              </button>
            );
          })}
        </section>

        {/* Ürün Vitrini (5 Sütunlu Geniş Izgara) */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
                  {searchQuery ? `"${searchQuery}" için sonuçlar` : 'Sana Özel Seçkin Ürünler'}
                </h2>
                {activeCategory && (
                  <button
                    type="button"
                    onClick={() => setActiveCategory('')}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-[#FF6000] text-white px-3 py-1 rounded-full shadow-xs hover:bg-[#E55600] transition"
                  >
                    {activeCategory}
                    <X className="w-3 h-3" />
                  </button>
                )}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchParams({})}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-neutral-900 text-white px-3 py-1 rounded-full"
                  >
                    Aramayı Temizle
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <p className="text-xs text-neutral-500 font-medium">
                Yüksek puanlı, hızlı teslimatlı ve güncel fırsat ürünleri
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl overflow-hidden border border-neutral-200/80 animate-pulse"
                >
                  <div className="aspect-square bg-neutral-200/60" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 bg-neutral-200/60 rounded w-1/3" />
                    <div className="h-3.5 bg-neutral-200/60 rounded w-full" />
                    <div className="h-5 bg-neutral-200/60 rounded w-1/2 mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-3xl p-16 text-center text-sm text-neutral-500 border border-neutral-200/80 shadow-xs">
              Bu kriterlere uygun ürün bulunamadı.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                {products.map((product, index) => {
                  const discountPct =
                    product.old_price && product.old_price > product.price
                      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
                      : 0;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      style={{ animationDelay: `${Math.min(index * 45, 350)}ms` }}
                      className="group luxury-card animate-fade-up rounded-3xl overflow-hidden text-left flex flex-col"
                    >
                      <div className="relative aspect-square w-full bg-neutral-50 p-2.5 overflow-hidden">
                        <img
                          src={product.image_url}
                          alt={product.title}
                          loading="lazy"
                          className="w-full h-full object-cover rounded-2xl group-hover:scale-[1.06] transition-transform duration-500 ease-out"
                        />
                        {discountPct > 0 && (
                          <span className="absolute top-4 left-4 bg-gradient-to-r from-[#E53935] to-[#FF6000] text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-md">
                            -%{discountPct}
                          </span>
                        )}
                        {/* Hover Hızlı İncele Etiketi */}
                        <div className="absolute inset-x-4 bottom-4 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none flex justify-center">
                          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-neutral-950/85 backdrop-blur-md text-white text-[11px] font-bold shadow-lg">
                            <Eye className="w-3.5 h-3.5 text-[#FF6000]" />
                            Hızlı İncele
                          </span>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-extrabold text-[#FF6000] uppercase tracking-wider truncate">
                              {product.category}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-500 shrink-0">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              4.9
                            </span>
                          </div>
                          <h3 className="text-[13px] sm:text-sm font-bold text-neutral-900 leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-[#FF6000] transition-colors">
                            {product.title}
                          </h3>
                          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md">
                            <Truck className="w-3 h-3" />
                            <span>Hızlı Teslimat</span>
                          </div>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-neutral-100">
                          <div className="tabular-nums">
                            {product.old_price && product.old_price > product.price && (
                              <p className="text-[11px] text-neutral-400 line-through">
                                {formatTL(product.old_price)}
                              </p>
                            )}
                            <p className="text-base sm:text-lg font-black text-neutral-950 leading-tight">
                              {formatTL(product.price)}
                            </p>
                          </div>

                          <div className="btn-luxury w-full h-10 rounded-xl bg-[#FFF3EC] text-[#FF6000] group-hover:bg-gradient-to-r group-hover:from-[#FF6000] group-hover:to-[#FF7A00] group-hover:text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all">
                            <span>Ürünü İncele</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {hasMore && (
                <div className="pt-4 pb-2 flex justify-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="btn-luxury px-12 h-12 rounded-2xl border-2 border-[#FF6000] bg-white text-xs sm:text-sm font-extrabold text-[#FF6000] hover:bg-[#FF6000] hover:text-white shadow-sm transition flex items-center gap-2 disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loadingMore ? 'Yükleniyor...' : 'Daha Fazla Ürün Göster'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />

      {/* VIP Modal */}
      {vipModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-5 animate-modal-backdrop"
          onClick={() => setVipModalOpen(false)}
        >
          <div
            className="w-full max-w-[440px] bg-white rounded-3xl p-6 shadow-2xl border border-neutral-200 space-y-5 animate-modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF6000] to-[#FF8500] text-white flex items-center justify-center shadow-md">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-neutral-900">VIP Premium Avantajları</h3>
                  <p className="text-xs text-neutral-500">
                    Mevcut Seviyeniz: VIP {user?.vip_level ?? 0}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVipModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-500 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { level: 'VIP 1', perk: 'Öncelikli sipariş onayı ve özel indirim kuponları' },
                { level: 'VIP 2', perk: 'Hızlandırılmış çekim onayı ve grup alımı avantajları' },
                { level: 'VIP 3', perk: 'Özel müşteri temsilcisi ve ekstra itibar puanı' },
              ].map((tier) => (
                <div
                  key={tier.level}
                  className="bg-neutral-50 border border-neutral-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <span className="font-black text-[#FF6000] shrink-0">{tier.level}</span>
                  <span className="text-neutral-600 text-right">{tier.perk}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setVipModalOpen(false);
                navigate(user ? '/deposit' : '/login');
              }}
              className="btn-luxury w-full h-12 rounded-2xl bg-gradient-to-r from-[#FF6000] to-[#FF7A00] text-white text-sm font-extrabold shadow-[0_10px_24px_-8px_rgba(255,96,0,0.6)]"
            >
              Bakiye Yükle &amp; Seviye Atla
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
};
