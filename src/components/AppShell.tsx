import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, FileText, ShoppingCart, User as UserIcon, Wallet } from 'lucide-react';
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
  bgClass = 'bg-[#F4F6F9]',
  narrow = false,
  hideDesktopHeader = false,
}) => {
  const location = useLocation();
  const { user, cartCount, settings } = useAuth();
  const siteName = settings.site_name?.trim() || BRAND_NAME;

  const navLinks = [
    { path: '/', label: 'Ana Sayfa', icon: Home },
    { path: '/orders', label: 'Sipariş', icon: FileText },
    { path: '/cart', label: 'Sepet', icon: ShoppingCart, badge: cartCount },
    { path: '/profile', label: 'Benim', icon: UserIcon },
  ];

  return (
    <div className={`min-h-screen w-full ${bgClass} flex flex-col`}>
      {/* Masaüstü Üst Navigasyon (md ve üzeri) */}
      {!hideDesktopHeader && (
        <header className="hidden md:block sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-2.5 group">
              <BrandLogo size="sm" variant="header" />
              <span className="font-bold text-[15px] text-slate-900 tracking-tight group-hover:text-slate-700 transition">
                {siteName}
              </span>
            </Link>

            <nav className="flex items-center gap-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`relative px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                          isActive ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'
                        }`}
                      >
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5">
              {user ? (
                <Link
                  to="/deposit"
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100/90 hover:bg-slate-200/70 border border-slate-200/80 transition"
                >
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-900 tabular-nums">
                    {formatTL(user.balance)}
                  </span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="px-4 h-9 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition flex items-center"
                >
                  Giriş Yap
                </Link>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Ana İçerik Konteyneri */}
      <div
        className={`w-full mx-auto flex-1 flex flex-col relative ${
          narrow ? 'max-w-[540px]' : 'max-w-[540px] md:max-w-5xl md:px-6'
        } ${showBottomNav ? 'pb-22 md:pb-10' : 'pb-8'}`}
      >
        {children}
      </div>

      {/* Masaüstü Alt Bilgi (Footer - Dinamik Footer/Auth Logosu ile) */}
      {!hideDesktopHeader && (
        <footer className="hidden md:block border-t border-slate-200/80 bg-white/70 mt-auto">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="sm" variant="footer" className="w-7 h-7 rounded-lg" />
              <span className="font-semibold text-slate-700">{siteName}</span>
              <span className="text-slate-300">·</span>
              <span>Güvenli Alışveriş &amp; Şeffaf Cüzdan Altyapısı</span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/help" className="hover:text-slate-900 transition">
                Yardım Merkezi
              </Link>
              <Link to="/orders" className="hover:text-slate-900 transition">
                Siparişlerim
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Mobil Alt Navigasyon (< md) */}
      {showBottomNav && <BottomNav />}
    </div>
  );
};
