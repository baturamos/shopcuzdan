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

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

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
      icon: Crown,
      iconBg: 'bg-amber-50 text-amber-600',
      onClick: () => setVipModalOpen(true),
    },
    {
      label: 'Grup Alımı',
      icon: Users,
      iconBg: 'bg-blue-50 text-[#2563EB]',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Grup Alımı' ? '' : 'Grup Alımı')),
      active: activeCategory === 'Grup Alımı',
    },
    {
      label: 'Fırsatlar',
      icon: Flame,
      iconBg: 'bg-rose-50 text-rose-600',
      onClick: () =>
        setActiveCategory((prev) => (prev === 'Fırsatlar' ? '' : 'Fırsatlar')),
      active: activeCategory === 'Fırsatlar',
    },
    {
      label: 'Davet Et',
      icon: Gift,
      iconBg: 'bg-emerald-50 text-[#10B981]',
      onClick: () => navigate(user ? '/invite' : '/login'),
    },
  ];

  return (
    <AppShell showBottomNav>
      {/* Üst Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" />
          <span className="font-bold text-[15px] text-[#111827] tracking-tight">
            {BRAND_NAME}
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-[#111827] bg-[#F5F6F8] hover:bg-gray-200/70 px-3 py-1.5 rounded-full transition"
          >
            <span>{language}</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
          </button>

          {langMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setLangMenuOpen(false)}
              />
              <div className="absolute right-0 mt-1.5 w-32 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setLanguage(lang);
                      setLangMenuOpen(false);
                      showToast(`Dil seçimi: ${lang}`, 'default');
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-medium text-[#111827] hover:bg-[#F5F6F8] flex items-center justify-between"
                  >
                    <span>{lang}</span>
                    {language === lang && <Check className="w-3.5 h-3.5 text-[#10B981]" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </header>

      <main className="px-3.5 pt-3.5 space-y-4">
        {/* Hızlı İşlem Izgarası (4 Sütunlu Beyaz Kart) */}
        <section className="bg-white rounded-2xl p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-gray-100/80">
          <div className="grid grid-cols-4 gap-2">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`flex flex-col items-center gap-2 py-1.5 rounded-xl transition active:scale-95 ${
                    item.active ? 'bg-gray-100 ring-1 ring-[#111827]/15' : 'hover:bg-gray-50'
                  }`}
                >
                  <span
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center ${item.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#111827] leading-tight text-center">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Günlük Öneri Bölümü */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-bold text-[#111827]">Günlük Öneri</h2>
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium bg-[#111827] text-white px-2.5 py-0.5 rounded-full"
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
                className="text-xs font-semibold text-[#2563EB]"
              >
                Giriş Yap
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-100 animate-pulse"
                >
                  <div className="aspect-square bg-gray-200/70" />
                  <div className="p-3 space-y-2">
                    <div className="h-3.5 bg-gray-200/70 rounded w-full" />
                    <div className="h-3.5 bg-gray-200/70 rounded w-2/3" />
                    <div className="h-4 bg-gray-200/70 rounded w-1/2 mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-sm text-gray-500 border border-gray-100">
              Bu kategoride henüz ürün bulunmuyor.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                {products.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                    className="bg-white rounded-2xl overflow-hidden border border-gray-100/90 shadow-[0_1px_4px_rgba(0,0,0,0.03)] text-left hover:shadow-md active:scale-[0.99] transition flex flex-col"
                  >
                    <div className="aspect-square w-full bg-gray-50 overflow-hidden">
                      <img
                        src={product.image_url}
                        alt={product.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                      <h3 className="text-[13px] font-medium text-[#111827] leading-snug line-clamp-2 min-h-[2.35rem]">
                        {product.title}
                      </h3>
                      <div>
                        <p className="text-[15px] font-bold text-[#111827] leading-tight">
                          {formatTL(product.price)}
                        </p>
                        {product.old_price && product.old_price > product.price && (
                          <p className="text-[11px] text-gray-400 line-through mt-0.5">
                            {formatTL(product.old_price)}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {hasMore && (
                <div className="pt-2 pb-2 flex justify-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="px-10 h-10 rounded-full border border-gray-300 bg-white text-[13px] font-medium text-[#111827] hover:bg-gray-50 active:scale-95 transition flex items-center gap-2 disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {loadingMore ? 'Yükleniyor...' : 'Daha Fazla'}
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
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-5"
          onClick={() => setVipModalOpen(false)}
        >
          <div
            className="w-full max-w-[400px] bg-white rounded-3xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#111827]">VIP Seviye Avantajları</h3>
                  <p className="text-xs text-gray-500">
                    Mevcut Seviyeniz: VIP {user?.vip_level ?? 0}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVipModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500"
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
                  className="bg-[#F5F6F8] rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <span className="font-bold text-[#111827] shrink-0">{tier.level}</span>
                  <span className="text-gray-600 text-right">{tier.perk}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setVipModalOpen(false);
                navigate(user ? '/deposit' : '/login');
              }}
              className="w-full h-11 rounded-full bg-[#111827] text-white text-sm font-semibold hover:bg-black transition"
            >
              Bakiye Yükle &amp; Seviye Atla
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
};
