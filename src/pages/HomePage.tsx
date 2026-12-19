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
  ShieldCheck,
  ArrowUpRight,
  Zap,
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
@'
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
  ShieldCheck,
  ArrowUpRight,
  Zap,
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
      desc: 'Özel seviye ayrıcalıkları',
      icon: Crown,
      iconBg: 'bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20',
      onClick: () => setVipModalOpen(true),
    },
    {
      label: 'Grup Alımı',
      desc: 'Seçili toplu fırsatlar',
      icon: Users,
      iconBg: 'bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Grup Alımı' ? '' : 'Grup Alımı')),
      active: activeCategory === 'Grup Alımı',
    },
    {
      label: 'Fırsatlar',
      desc: 'Günün öne çıkanları',
      icon: Flame,
      iconBg: 'bg-rose-500/10 text-rose-600 ring-1 ring-rose-500/20',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Fırsatlar' ? '' : 'Fırsatlar')),
      active: activeCategory === 'Fırsatlar',
    },
    {
      label: 'Davet Et',
      desc: 'Arkadaşını davet et',
      icon: Gift,
      iconBg: 'bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20',
      onClick: () => navigate(user ? '/invite' : '/login'),
    },
  ];

  return (
    <AppShell showBottomNav>
      {/* Mobil Üst Bar (< md) */}
      <header className="md:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-xl border-b border-slate-200/70 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-0.5 rounded-xl bg-slate-950">
            <BrandLogo size="sm" variant="header" />
          </div>
          <span className="font-extrabold text-[15px] text-slate-950 tracking-tight">
            {siteName}
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 px-3 py-1.5 rounded-full transition"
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
              <div className="absolute right-0 mt-1.5 w-32 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-1.5 z-20">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setLanguage(lang);
                      setLangMenuOpen(false);
                      showToast(`Dil seçimi: ${lang}`, 'default');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center justify-between"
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

      <main className="px-3.5 md:px-0 pt-4 md:pt-7 space-y-6">
        {/* Premium Hero Vitrin */}
        <section className="relative overflow-hidden rounded-3xl bg-slate-950 text-white p-6 sm:p-8 md:p-10 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.45)] border border-slate-800/80">
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-semibold text-emerald-300 tracking-wide">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Güvenli Cüzdan &amp; Hızlı Teslimat</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-[1.15]">
                Seçkin fırsatlar,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-white">
                  şeffaf cüzdan deneyimi.
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-md">
                {siteName} ile günlük öne çıkan ürünleri keşfedin, VIP ayrıcalıkları ve anlık bakiye yönetimiyle güvenle alışveriş yapın.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {user ? (
                <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">
                      Mevcut Bakiyeniz · VIP {user.vip_level ?? 0}
                    </p>
                    <p className="text-lg font-extrabold tabular-nums text-white mt-0.5">
                      {formatTL(user.balance)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/deposit')}
                    className="ml-2 px-4 h-9 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:bg-emerald-300 transition flex items-center gap-1"
                  >
                    Yükle
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="px-6 h-11 rounded-full bg-white text-slate-950 text-xs sm:text-sm font-bold hover:bg-slate-100 transition shadow-sm flex items-center gap-1.5"
                  >
                    Hemen Başla
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVipModalOpen(true)}
                    className="px-5 h-11 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    VIP Avantajları
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Hızlı İşlem Kartları */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`group premium-card rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 text-left active:scale-[0.98] ${
                  item.active ? '!border-slate-950 ring-1 ring-slate-950/15 bg-slate-50/70' : ''
                }`}
              >
                <span
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${item.iconBg}`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <span className="text-xs sm:text-[13px] font-bold text-slate-950 leading-tight block truncate">
                    {item.label}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5 block truncate">
                    {item.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Günlük Öneri Bölümü */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-slate-950 text-white flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 tracking-tight leading-none">
                  Günlük Öneri
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 hidden sm:block">
                  Günün en çok tercih edilen seçkin ürünleri
                </p>
              </div>
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('')}
                  className="ml-2 inline-flex items-center gap-1 text-[11px] font-bold bg-slate-950 text-white px-3 py-1 rounded-full hover:bg-slate-800 transition"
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
                className="md:hidden text-xs font-bold text-slate-950 hover:text-slate-700 transition"
              >
                Giriş Yap
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 animate-pulse"
                >
                  <div className="aspect-square bg-slate-200/60" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 bg-slate-200/60 rounded w-1/3" />
                    <div className="h-3.5 bg-slate-200/60 rounded w-full" />
                    <div className="h-4 bg-slate-200/60 rounded w-1/2 mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center text-sm text-slate-500 border border-slate-200/80 shadow-xs">
              Bu kategoride henüz ürün bulunmuyor.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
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
                      className="group premium-card rounded-2xl overflow-hidden text-left active:scale-[0.99] flex flex-col"
                    >
                      <div className="relative aspect-square w-full bg-slate-100 overflow-hidden">
                        <img
                          src={product.image_url}
                          alt={product.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500 ease-out"
                        />
                        {discountPct > 0 && (
                          <span className="absolute top-3 left-3 bg-slate-950/90 backdrop-blur-md text-emerald-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full tracking-wide shadow-sm">
                            -%{discountPct}
                          </span>
                        )}
                      </div>

                      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <span className="inline-block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {product.category}
                          </span>
                          <h3 className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-slate-700 transition">
                            {product.title}
                          </h3>
                        </div>

                        <div className="flex items-end justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="tabular-nums">
                            <p className="text-[15px] sm:text-base font-extrabold text-slate-950 leading-tight">
                              {formatTL(product.price)}
                            </p>
                            {product.old_price && product.old_price > product.price && (
                              <p className="text-[11px] text-slate-400 line-through mt-0.5">
                                {formatTL(product.old_price)}
                              </p>
                            )}
                          </div>
                          <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 group-hover:bg-slate-950 group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <ArrowUpRight className="w-4 h-4" />
                          </span>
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
                    className="px-10 h-11 rounded-full border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-950 hover:bg-slate-950 hover:text-white hover:border-slate-950 active:scale-95 shadow-xs transition flex items-center gap-2 disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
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
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center px-5 animate-modal-backdrop"
          onClick={() => setVipModalOpen(false)}
        >
          <div
            className="w-full max-w-[430px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-200/80 space-y-5 animate-modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-slate-950 text-amber-400 flex items-center justify-center shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">VIP Seviye Avantajları</h3>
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

            <div className="space-y-2.5 text-xs">
              {[
                { level: 'VIP 1', perk: 'Öncelikli sipariş onayı ve özel indirim kuponları' },
                { level: 'VIP 2', perk: 'Hızlandırılmış çekim onayı ve grup alımı avantajları' },
                { level: 'VIP 3', perk: 'Özel müşteri temsilcisi ve ekstra itibar puanı' },
              ].map((tier) => (
                <div
                  key={tier.level}
                  className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <span className="font-extrabold text-slate-950 shrink-0">{tier.level}</span>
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
              className="w-full h-11 rounded-full bg-slate-950 text-white text-sm font-bold hover:bg-slate-800 active:scale-[0.99] transition shadow-sm"
            >
              Bakiye Yükle &amp; Seviye Atla
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
};
