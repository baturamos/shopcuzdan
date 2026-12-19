import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  User as UserIcon,
  Wallet,
  Package,
  ShieldCheck,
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
  bgClass = 'bg-[#F5F5F5]',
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
      {/* Masaüstü Hepsiburada Tarzı Üst Bar */}
      {!hideDesktopHeader && (
        <header className="hidden md:block sticky top-0 z-30 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
          {/* Üst Mini Link Şeridi */}
          <div className="border-b border-neutral-100 bg-neutral-50/80">
            <div className="max-w-6xl mx-auto px-6 h-8 flex items-center justify-between text-[11px] text-neutral-500 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF6000]" />
                Güvenli Alışveriş &amp; Anında Cüzdan Onayı
              </span>
              <div className="flex items-center gap-4">
                <Link to="/orders" className="hover:text-[#FF6000] transition">
                  Siparişlerim
                </Link>
                <Link to="/help" className="hover:text-[#FF6000] transition">
                  Müşteri Hizmetleri
                </Link>
                <Link to="/invite" className="text-[#FF6000] font-semibold hover:underline">
                  Arkadaşını Davet Et
                </Link>
              </div>
            </div>
          </div>

          {/* Ana Header */}
          <div className="max-w-6xl mx-auto px-6 h-[76px] flex items-center justify-between gap-6">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
              <BrandLogo size="sm" variant="header" />
              <div className="flex flex-col">
                <span className="font-black text-[22px] text-[#FF6000] tracking-tight leading-none">
                  {siteName.toLowerCase()}
                </span>
                <span className="text-[10px] font-semibold text-neutral-400 mt-0.5">
                  cüzdan &amp; alışveriş
                </span>
              </div>
            </Link>

            {/* Arama Çubuğu */}
            <form onSubmit={handleSearch} className="flex-1 max-w-xl">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-neutral-400 absolute left-4 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Ürün, kategori veya marka ara"
                  className="w-full h-11 pl-11 pr-24 rounded-lg border-2 border-[#FF6000] bg-white text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 transition"
                />
                <button
                  type="submit"
                  className="absolute right-0 top-0 bottom-0 px-5 rounded-r-lg bg-[#FF6000] hover:bg-[#E55600] text-white text-xs font-bold tracking-wide transition"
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
                    className="h-11 px-3.5 rounded-lg border border-neutral-200 hover:border-[#FF6000] bg-white flex items-center gap-2.5 transition"
                  >
                    <Wallet className="w-4 h-4 text-[#FF6000]" />
                    <div className="flex flex-col leading-tight">
                      <span className="text-[10px] text-neutral-500 font-medium">Cüzdanım</span>
                      <span className="text-xs font-extrabold text-neutral-900 tabular-nums">
                        {formatTL(user.balance)}
                      </span>
                    </div>
                  </Link>
                  <Link
                    to="/profile"
                    className={`h-11 px-3.5 rounded-lg border flex items-center gap-2 text-xs font-bold transition ${
                      location.pathname.startsWith('/profile')
                        ? 'border-[#FF6000] text-[#FF6000] bg-orange-50/60'
                        : 'border-neutral-200 text-neutral-700 hover:border-neutral-300'
                    }`}
                  >
                    <UserIcon className="w-4 h-4" />
                    <span>Hesabım</span>
                  </Link>
                </>
              ) : (
                <Link
                  to="/login"
                  className="h-11 px-4 rounded-lg border-2 border-neutral-300 hover:border-[#FF6000] text-neutral-800 flex items-center gap-2 transition"
                >
                  <UserIcon className="w-4 h-4 text-neutral-600" />
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-bold">Giriş Yap</span>
                    <span className="text-[10px] text-neutral-500">veya üye ol</span>
                  </div>
                </Link>
              )}

              <Link
                to="/cart"
                className="h-11 px-4 rounded-lg bg-[#6B7280] hover:bg-[#FF6000] text-white flex items-center gap-2.5 font-bold text-xs transition relative"
              >
                <div className="relative">
                  <ShoppingCart className="w-4 h-4" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#FF6000] border border-white text-white text-[10px] font-extrabold flex items-center justify-center">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </div>
                <span>Sepetim</span>
              </Link>
            </div>
          </div>

          {/* Hepsiburada İmza Çok Renkli Şerit */}
          <div className="hb-rainbow-bar" />
        </header>
      )}

      {/* Ana İçerik */}
      <div
        className={`w-full mx-auto flex-1 flex flex-col relative ${
          narrow ? 'max-w-[540px]' : 'max-w-[540px] md:max-w-6xl md:px-6'
        } ${showBottomNav ? 'pb-22 md:pb-12' : 'pb-10'}`}
      >
        {children}
      </div>

      {/* Masaüstü Alt Bilgi */}
      {!hideDesktopHeader && (
        <footer className="hidden md:block bg-white border-t border-neutral-200 mt-auto">
          <div className="hb-rainbow-bar" />
          <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-neutral-500">
            <div className="flex items-center gap-3">
              <span className="font-black text-base text-[#FF6000] tracking-tight">
                {siteName.toLowerCase()}
              </span>
              <span className="text-neutral-300">|</span>
              <span className="inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#FF6000]" />
                Hızlı Teslimat &amp; Güvenli Cüzdan Altyapısı
              </span>
            </div>
            <div className="flex items-center gap-5 font-medium">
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
