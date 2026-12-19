import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  User as UserIcon,
  Wallet,
  Package,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BottomNav } from './BottomNav';
import { BrandLogo } from './BrandLogo';
import { BRAND_NAME } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import { formatTL } from '../utils/format';

interface AppShellProps {
  children: React.ReactNode;
  showBottomNav?: boolean;
  bgClass?: string;
  narrow?: boolean;
  hideDesktopHeader?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  showBottomNav = false,
  bgClass = 'bg-[#F6F7F9]',
  narrow = false,
  hideDesktopHeader = false,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, cartCount, settings } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const siteName = settings.site_name?.trim() || BRAND_NAME;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/?search=${encodeURIComponent(q)}` : '/');
  };

  return (
    <div className={`min-h-screen w-full ${bgClass} flex flex-col selection:bg-[#FF6000] selection:text-white`}>
      {/* Masaüstü Geniş Ultra-Premium Üst Bar */}
      {!hideDesktopHeader && (
        <header className="hidden md:block sticky top-0 z-30 bg-white/90 backdrop-blur-xl shadow-[0_4px_24px_-8px_rgba(15,23,42,0.08)]">
          {/* Üst Bilgi Şeridi */}
          <div className="border-b border-neutral-100 bg-neutral-50/90">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-9 flex items-center justify-between text-[11px] text-neutral-500 font-medium">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-neutral-700 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#FF6000]" />
                  256-Bit Güvenli Alışveriş &amp; Anında Cüzdan Onayı
                </span>
                <span className="text-neutral-300">|</span>
                <span className="inline-flex items-center gap-1 text-[#FF6000] font-semibold">
                  <Sparkles className="w-3 h-3" />
                  VIP Üyelere Özel Günlük Fırsatlar
                </span>
              </div>
              <div className="flex items-center gap-5">
                <Link to="/orders" className="hover:text-[#FF6000] transition">
                  Siparişlerim
                </Link>
                <Link to="/help" className="hover:text-[#FF6000] transition">
                  Müşteri Hizmetleri
                </Link>
                <Link to="/invite" className="text-[#FF6000] font-bold hover:underline">
                  Arkadaşını Davet Et
                </Link>
              </div>
            </div>
          </div>

          {/* Ana Header: Sadece Logo + Geniş Arama + Aksiyonlar */}
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-[80px] flex items-center justify-between gap-8">
            {/* Sadece Logo */}
            <Link
              to="/"
              className="flex items-center shrink-0 hover:opacity-90 active:scale-[0.98] transition"
              aria-label={siteName}
            >
              <BrandLogo size="md" variant="header" />
            </Link>

            {/* Geniş Arama Çubuğu */}
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
              <div className="relative flex items-center group">
                <Search className="w-4 h-4 text-neutral-400 group-focus-within:text-[#FF6000] absolute left-4 pointer-events-none transition-colors" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Ürün, kategori veya marka ara..."
                  className="w-full h-12 pl-11 pr-28 rounded-2xl border-2 border-neutral-200 hover:border-neutral-300 focus:border-[#FF6000] bg-neutral-50/70 focus:bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-4 focus:ring-[#FF6000]/12 transition-all"
                />
                <button
                  type="submit"
                  className="btn-luxury absolute right-1.5 top-1.5 bottom-1.5 px-6 rounded-xl bg-gradient-to-r from-[#FF6000] to-[#FF7A00] hover:from-[#E55600] hover:to-[#FF6000] text-white text-xs font-extrabold tracking-wide shadow-sm"
                >
                  ARA
                </button>
              </div>
            </form>

            {/* Sağ Aksiyonlar */}
            <div className="flex items-center gap-3 shrink-0">
              {user ? (
                <>
                  <Link
                    to="/deposit"
                    className="h-12 px-4 rounded-2xl border border-neutral-200/90 hover:border-[#FF6000]/60 bg-white hover:bg-orange-50/40 flex items-center gap-3 shadow-2xs transition-all group"
                  >
                    <span className="w-8 h-8 rounded-xl bg-[#FFF3EC] text-[#FF6000] flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Wallet className="w-4 h-4" />
                    </span>
                    <div className="flex flex-col leading-tight">
                      <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider">
                        Cüzdanım
                      </span>
                      <span className="text-sm font-black text-neutral-900 tabular-nums">
                        {formatTL(user.balance)}
                      </span>
                    </div>
                  </Link>
                  <Link
                    to="/profile"
                    className={`h-12 px-4 rounded-2xl border flex items-center gap-2 text-xs font-bold transition-all ${
                      location.pathname.startsWith('/profile')
                        ? 'border-[#FF6000] text-[#FF6000] bg-orange-50/70'
                        : 'border-neutral-200/90 text-neutral-700 bg-white hover:border-neutral-300 hover:bg-neutral-50'
                    }`}
                  >
                    <UserIcon className="w-4 h-4" />
                    <span>Hesabım</span>
                  </Link>
                </>
              ) : (
                <Link
                  to="/login"
                  className="h-12 px-5 rounded-2xl border-2 border-neutral-200 hover:border-[#FF6000] bg-white text-neutral-800 flex items-center gap-2.5 transition-all"
                >
                  <UserIcon className="w-4 h-4 text-[#FF6000]" />
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-extrabold">Giriş Yap</span>
                    <span className="text-[10px] text-neutral-500">veya üye ol</span>
                  </div>
                </Link>
              )}

              <Link
                to="/cart"
                className="btn-luxury h-12 px-5 rounded-2xl bg-[#18181B] hover:bg-[#FF6000] text-white flex items-center gap-2.5 font-extrabold text-xs shadow-sm"
              >
                <div className="relative">
                  <ShoppingCart className="w-4 h-4" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6000] ring-2 ring-white text-white text-[10px] font-black flex items-center justify-center">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </div>
                <span>Sepetim</span>
              </Link>
            </div>
          </div>

          <div className="hb-rainbow-bar" />
        </header>
      )}

      {/* Ana İçerik Konteyneri (Geniş 1440px) */}
      <div
        className={`w-full mx-auto flex-1 flex flex-col relative ${
          narrow ? 'max-w-[540px]' : 'max-w-[540px] md:max-w-[1440px] md:px-6 lg:px-10'
        } ${showBottomNav ? 'pb-22 md:pb-14' : 'pb-10'}`}
      >
        {children}
      </div>

      {/* Masaüstü Alt Bilgi */}
      {!hideDesktopHeader && (
        <footer className="hidden md:block bg-white border-t border-neutral-200/80 mt-auto">
          <div className="hb-rainbow-bar" />
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-6 flex items-center justify-between text-xs text-neutral-500">
            <div className="flex items-center gap-4">
              <BrandLogo size="sm" variant="footer" />
              <span className="text-neutral-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Package className="w-4 h-4 text-[#FF6000]" />
                Hızlı Teslimat &amp; Güvenli Cüzdan Altyapısı
              </span>
            </div>
            <div className="flex items-center gap-6 font-semibold">
              <Link to="/help" className="hover:text-[#FF6000] transition">
                Yardım Merkezi
              </Link>
              <Link to="/orders" className="hover:text-[#FF6000] transition">
                Sipariş Takibi
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Mobil Alt Navigasyon */}
      {showBottomNav && <BottomNav />}
    </div>
  );
};
