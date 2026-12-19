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
  Tag,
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

const PAGE_SIZE = 8;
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
      sub: 'Günün indirimleri',
      icon: Flame,
      bg: 'bg-[#FFF3EC] text-[#FF6000]',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Fırsatlar' ? '' : 'Fırsatlar')),
      active: activeCategory === 'Fırsatlar',
    },
    {
      label: 'Grup Alımı',
      sub: 'Birlikte ucuza al',
      icon: Users,
      bg: 'bg-[#E0F7FA] text-[#0096C7]',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Grup Alımı' ? '' : 'Grup Alımı')),
      active: activeCategory === 'Grup Alımı',
    },
    {
      label: 'VIP Premium',
      sub: 'Özel ayrıcalıklar',
      icon: Crown,
      bg: 'bg-[#F3E8FF] text-[#7B2CBF]',
      onClick: () => setVipModalOpen(true),
    },
    {
      label: 'Davet Et Kazan',
      sub: 'Arkadaş bonusu',
      icon: Gift,
      bg: 'bg-[#E8F8F2] text-[#2A9D8F]',
      onClick: () => navigate(user ? '/invite' : '/login'),
    },
  ];

  return (
    <AppShell showBottomNav>
      {/* Mobil Hepsiburada Tarzı Üst Bar */}
      <header className="md:hidden sticky top-0 z-20 bg-white shadow-xs">
        <div className="px-4 h-13 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" variant="header" />
            <span className="font-black text-lg text-[#FF6000] tracking-tight">
              {siteName.toLowerCase()}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              className="flex items-center gap-1 text-xs font-semibold text-neutral-700 bg-neutral-100 px-2.5 py-1.5 rounded-lg"
            >
              <span>{language}</span>
              <ChevronDown className="w-3.5 h-3.5 text-neutral-500" />
            </button>

            {langMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setLangMenuOpen(false)} />
                <div className="absolute right-0 mt-1.5 w-32 bg-white rounded-xl shadow-lg border border-neutral-200 py-1 z-20">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setLanguage(lang);
                        setLangMenuOpen(false);
                        showToast(`Dil seçimi: ${lang}`, 'default');
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-neutral-800 hover:bg-orange-50 flex items-center justify-between"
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

        {/* Mobil Arama Çubuğu */}
        <form onSubmit={handleMobileSearch} className="px-3.5 pb-2.5">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={mobileSearch}
              onChange={(e) => setMobileSearch(e.target.value)}
              placeholder="Ürün, kategori veya marka ara"
              className="w-full h-10 pl-10 pr-4 rounded-lg bg-neutral-100 border border-neutral-200 text-xs text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:border-[#FF6000] focus:bg-white transition"
            />
          </div>
        </form>
        <div className="hb-rainbow-bar" />
      </header>

      <main className="px-3.5 md:px-0 pt-3.5 md:pt-5 space-y-5">
        {/* Kategori Şeridi */}
        <nav className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORY_TABS.map((cat) => {
            const isAll = cat === 'Tümü';
            const isActive = isAll ? activeCategory === '' : activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(isAll ? '' : cat)}
                className={`px-4 h-9 rounded-lg text-xs font-bold whitespace-nowrap transition shrink-0 ${
                  isActive
                    ? 'bg-[#FF6000] text-white shadow-xs'
                    : 'bg-white text-neutral-700 border border-neutral-200 hover:border-[#FF6000] hover:text-[#FF6000]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>

        {/* Hepsiburada Kampanya Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#FF6000] via-[#FF7A00] to-[#FF922B] text-white p-5 sm:p-7 md:p-8 shadow-sm">
          <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/15 blur-2xl" />
          <div className="pointer-events-none absolute right-24 -bottom-16 w-48 h-48 rounded-full bg-yellow-300/20 blur-2xl" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/20 text-[11px] font-extrabold uppercase tracking-wider">
                <Tag className="w-3 h-3" />
                Günün Süper Teklifleri
              </span>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight leading-tight">
                Aradığın tüm fırsatlar tek tıkla kapında!
              </h1>
              <p className="text-xs sm:text-sm text-white/90 font-medium">
                {siteName} cüzdanınla anında öde, VIP ayrıcalıkları ve süper indirimleri kaçırma.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {user ? (
                <div className="bg-white text-neutral-900 rounded-xl px-4 py-3 shadow-md flex items-center gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-neutral-500 uppercase">
                      Cüzdan Bakiyesi · VIP {user.vip_level ?? 0}
                    </p>
                    <p className="text-base sm:text-lg font-black text-[#FF6000] tabular-nums">
                      {formatTL(user.balance)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/deposit')}
                    className="px-4 h-9 rounded-lg bg-[#FF6000] hover:bg-[#E55600] text-white text-xs font-bold transition"
                  >
                    Bakiye Yükle
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="px-6 h-11 rounded-xl bg-white text-[#FF6000] hover:bg-neutral-50 text-xs sm:text-sm font-extrabold shadow-sm transition"
                >
                  Hemen Giriş Yap
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Hızlı Kampanya Kutuları */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`hb-card rounded-xl p-3 sm:p-3.5 flex items-center gap-3 text-left ${
                  item.active ? '!border-[#FF6000] ring-1 ring-[#FF6000]/30' : ''
                }`}
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.bg}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <span className="text-xs sm:text-[13px] font-bold text-neutral-900 block truncate">
                    {item.label}
                  </span>
                  <span className="text-[11px] text-neutral-500 block truncate">
                    {item.sub}
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Ürün Vitrini */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold text-neutral-900 tracking-tight">
                {searchQuery ? `"${searchQuery}" için sonuçlar` : 'Sana Özel Öneriler'}
              </h2>
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#FF6000] text-white px-2.5 py-1 rounded-md"
                >
                  {activeCategory}
                  <X className="w-3 h-3" />
                </button>
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="inline-flex items-center gap-1 text-[11px] font-bold bg-neutral-800 text-white px-2.5 py-1 rounded-md"
                >
                  Aramayı Temizle
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl overflow-hidden border border-neutral-200 animate-pulse"
                >
                  <div className="aspect-square bg-neutral-200/70" />
                  <div className="p-3.5 space-y-2.5">
                    <div className="h-3 bg-neutral-200/70 rounded w-1/3" />
                    <div className="h-3.5 bg-neutral-200/70 rounded w-full" />
                    <div className="h-5 bg-neutral-200/70 rounded w-1/2 mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center text-sm text-neutral-500 border border-neutral-200">
              Bu kriterlere uygun ürün bulunamadı.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {products.map((product) => {
                  const discountPct =
                    product.old_price && product.old_price > product.price
                      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
                      : 0;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="group hb-card rounded-xl overflow-hidden text-left flex flex-col"
                    >
                      <div className="relative aspect-square w-full bg-white p-2 border-b border-neutral-100 overflow-hidden">
                        <img
                          src={product.image_url}
                          alt={product.title}
                          loading="lazy"
                          className="w-full h-full object-cover rounded-lg group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        {discountPct > 0 && (
                          <span className="absolute top-3 left-3 bg-[#E53935] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs">
                            %{discountPct} İndirim
                          </span>
                        )}
                      </div>

                      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-bold text-[#FF6000] uppercase truncate">
                              {product.category}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-500 shrink-0">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              4.8
                            </span>
                          </div>
                          <h3 className="text-[13px] font-semibold text-neutral-800 leading-snug line-clamp-2 min-h-[2.3rem]">
                            {product.title}
                          </h3>
                          <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                            <Truck className="w-3 h-3" />
                            <span>Hızlı Teslimat</span>
                          </div>
                        </div>

                        <div className="space-y-2.5 pt-1">
                          <div className="tabular-nums">
                            {product.old_price && product.old_price > product.price && (
                              <p className="text-[11px] text-neutral-400 line-through">
                                {formatTL(product.old_price)}
                              </p>
                            )}
                            <p className="text-base sm:text-[17px] font-black text-neutral-900 leading-tight">
                              {formatTL(product.price)}
                            </p>
                          </div>

                          <div className="w-full h-9 rounded-lg bg-[#FFF3EC] text-[#FF6000] group-hover:bg-[#FF6000] group-hover:text-white text-xs font-extrabold flex items-center justify-center transition-colors">
                            Ürünü İncele
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {hasMore && (
                <div className="pt-3 pb-2 flex justify-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="px-10 h-11 rounded-lg border-2 border-[#FF6000] bg-white text-xs sm:text-sm font-extrabold text-[#FF6000] hover:bg-[#FF6000] hover:text-white transition flex items-center gap-2 disabled:opacity-60"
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
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center px-5 animate-modal-backdrop"
          onClick={() => setVipModalOpen(false)}
        >
          <div
            className="w-full max-w-[420px] bg-white rounded-2xl p-6 shadow-2xl border border-neutral-200 space-y-4 animate-modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#FFF3EC] text-[#FF6000] flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-neutral-900">VIP Premium Avantajları</h3>
                  <p className="text-xs text-neutral-500">
                    Mevcut Seviyeniz: VIP {user?.vip_level ?? 0}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVipModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { level: 'VIP 1', perk: 'Öncelikli sipariş onayı ve özel indirim kuponları' },
                { level: 'VIP 2', perk: 'Hızlandırılmış çekim onayı ve grup alımı avantajları' },
                { level: 'VIP 3', perk: 'Özel müşteri temsilcisi ve ekstra itibar puanı' },
              ].map((tier) => (
                <div
                  key={tier.level}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <span className="font-extrabold text-[#FF6000] shrink-0">{tier.level}</span>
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
              className="w-full h-11 rounded-xl bg-[#FF6000] hover:bg-[#E55600] text-white text-sm font-extrabold transition"
            >
              Bakiye Yükle &amp; Seviye Atla
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
};
