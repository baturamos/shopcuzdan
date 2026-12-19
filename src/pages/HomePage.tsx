import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

  const { user, settings } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const siteName = settings.site_name?.trim() || BRAND_NAME;

  const fetchProducts = useCallback(
    async (offset: number, append: boolean, category: string) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      try {
        const params = new URLSearchParams({
          offset: String(offset),
          limit: String(PAGE_SIZE),
        });
        if (category) params.set('category', category);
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
    void fetchProducts(0, false, activeCategory);
  }, [fetchProducts, activeCategory]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    void fetchProducts(products.length, true, activeCategory);
  };

  const quickActions = [
    {
      label: 'VIP Yükselt',
      desc: 'Özel seviye avantajları',
      icon: Crown,
      iconBg: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/60',
      onClick: () => setVipModalOpen(true),
    },
    {
      label: 'Grup Alımı',
      desc: 'Seçili toplu fırsatlar',
      icon: Users,
      iconBg: 'bg-blue-50 text-blue-600 ring-1 ring-blue-200/60',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Grup Alımı' ? '' : 'Grup Alımı')),
      active: activeCategory === 'Grup Alımı',
    },
    {
      label: 'Fırsatlar',
      desc: 'Günün öne çıkanları',
      icon: Flame,
      iconBg: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/60',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Fırsatlar' ? '' : 'Fırsatlar')),
      active: activeCategory === 'Fırsatlar',
    },
    {
      label: 'Davet Et',
      desc: 'Arkadaşını davet et',
      icon: Gift,
      iconBg: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60',
      onClick: () => navigate(user ? '/invite' : '/login'),
    },
  ];

  return (
    <AppShell showBottomNav>
      {/* Mobil Üst Bar (< md) */}
      <header className="md:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/70 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" variant="header" />
          <span className="font-bold text-[15px] text-slate-900 tracking-tight">
            {siteName}
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100/90 hover:bg-slate-200/70 border border-slate-200/70 px-3 py-1.5 rounded-full transition"
          >
            <span>{language}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {langMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setLangMenuOpen(false)}
              />
              <div className="absolute right-0 mt-1.5 w-32 bg-white rounded-xl shadow-lg border border-slate-200/80 py-1 z-20">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setLanguage(lang);
                      setLangMenuOpen(false);
                      showToast(`Dil seçimi: ${lang}`, 'default');
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-medium text-slate-900 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>{lang}</span>
                    {language === lang && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </header>

      <main className="px-3.5 md:px-0 pt-4 md:pt-6 space-y-5">
        {/* Hızlı İşlem Izgarası */}
        <section className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] border border-slate-200/80">
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`flex flex-col md:flex-row items-center md:justify-start gap-2 md:gap-3 py-2 md:px-3.5 md:py-3 rounded-xl transition active:scale-[0.98] ${
                    item.active
                      ? 'bg-slate-900/5 ring-1 ring-slate-900/20'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="text-center md:text-left">
                    <span className="text-[11px] sm:text-xs font-bold text-slate-900 leading-tight block">
                      {item.label}
                    </span>
                    <span className="hidden md:block text-[11px] text-slate-500 mt-0.5">
                      {item.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Günlük Öneri Bölümü */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[17px] sm:text-lg font-bold text-slate-900 tracking-tight">
                Günlük Öneri
              </h2>
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold bg-slate-900 text-white px-2.5 py-1 rounded-full hover:bg-slate-800 transition"
                >
                  {activeCategory}
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            {!user && (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="md:hidden text-xs font-semibold text-blue-600 hover:text-blue-700 transition"
              >
                Giriş Yap
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 animate-pulse"
                >
                  <div className="aspect-square bg-slate-200/60" />
                  <div className="p-3.5 space-y-2">
                    <div className="h-3.5 bg-slate-200/60 rounded w-full" />
                    <div className="h-3.5 bg-slate-200/60 rounded w-2/3" />
                    <div className="h-4 bg-slate-200/60 rounded w-1/2 mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-sm text-slate-500 border border-slate-200/80">
              Bu kategoride henüz ürün bulunmuyor.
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
                      className="group bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] text-left hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)] hover:border-slate-300/90 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 flex flex-col"
                    >
                      <div className="relative aspect-square w-full bg-slate-100 overflow-hidden">
                        <img
                          src={product.image_url}
                          alt={product.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                        />
                        {discountPct > 0 && (
                          <span className="absolute top-2.5 left-2.5 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            -%{discountPct}
                          </span>
                        )}
                      </div>
                      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                            {product.category}
                          </span>
                          <h3 className="text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.3rem]">
                            {product.title}
                          </h3>
                        </div>
                        <div className="tabular-nums pt-0.5">
                          <p className="text-[15px] font-extrabold text-slate-900 leading-tight">
                            {formatTL(product.price)}
                          </p>
                          {product.old_price && product.old_price > product.price && (
                            <p className="text-[11px] text-slate-400 line-through mt-0.5">
                              {formatTL(product.old_price)}
                            </p>
                          )}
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
                    className="px-10 h-10 rounded-full border border-slate-300 bg-white text-[13px] font-semibold text-slate-900 hover:bg-slate-50 hover:border-slate-400 active:scale-95 shadow-2xs transition flex items-center gap-2 disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {loadingMore ? 'Yükleniyor...' : 'Daha Fazla Göster'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* Ürün Detay Modalı */}
      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />

      {/* VIP Yükselt Bilgi Modalı */}
      {vipModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center px-5 animate-modal-backdrop"
          onClick={() => setVipModalOpen(false)}
        >
          <div
            className="w-full max-w-[420px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-200/80 space-y-4 animate-modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">VIP Seviye Avantajları</h3>
                  <p className="text-xs text-slate-500">
                    Mevcut Seviyeniz: VIP {user?.vip_level ?? 0}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVipModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 transition"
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
                  className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <span className="font-bold text-slate-900 shrink-0">{tier.level}</span>
                  <span className="text-slate-600 text-right">{tier.perk}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setVipModalOpen(false);
                navigate(user ? '/deposit' : '/login');
              }}
              className="w-full h-11 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition shadow-sm"
            >
              Bakiye Yükle &amp; Seviye Atla
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
};
