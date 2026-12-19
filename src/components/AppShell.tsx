import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, FileText, ShoppingCart, User as UserIcon, Wallet, ShieldCheck } from 'lucide-react';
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
  bgClass = 'bg-[#F6F8FB]',
  narrow = false,
  hideDesktopHeader = false,
}) => {
  const location = useLocation();
  const { user, cartCount, settings } = useAuth();
  const siteName = settings.site_name?.trim() || BRAND_NAME;

  const navLinks = [
    { path: '/', label: 'Ana Sayfa', icon: Home },
    { path: '/orders', label: 'Siparişler', icon: FileText },
    { path: '/cart', label: 'Sepet', icon: ShoppingCart, badge: cartCount },
    { path: '/profile', label: 'Hesabım', icon: UserIcon },
  ];

  return (
    <div className={`min-h-screen w-full ${bgClass} flex flex-col selection:bg-slate-900 selection:text-white`}>
      {/* Masaüstü Üst Navigasyon */}
      {!hideDesktopHeader && (
        <header className="hidden md:block sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-slate-200/70 shadow-[0_1px_12px_-6px_rgba(15,23,42,0.08)]">
          <div className="max-w-6xl mx-auto px-6 h-[70px] flex items-center justify-between gap-6">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="p-0.5 rounded-xl bg-gradient-to-br from-slate-900 to-slate-700 shadow-sm group-hover:scale-[1.03] transition">
                <BrandLogo size="sm" variant="header" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-[16px] text-slate-950 tracking-tight leading-none">
                  {siteName}
                </span>
                <span className="text-[10px] font-medium text-slate-400 tracking-wide uppercase mt-1">
                  Premium Alışveriş
                </span>
              </div>
            </Link>

            <nav className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/60">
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
                    className={`relative px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
                      isActive
                        ? 'bg-slate-950 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-950 hover:bg-white/80'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                          isActive ? 'bg-emerald-400 text-slate-950' : 'bg-slate-950 text-white'
                        }`}
                      >
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-3">
              {user ? (
                <Link
                  to="/deposit"
                  className="flex items-center gap-2.5 pl-3 pr-4 py-2 rounded-full bg-slate-950 text-white hover:bg-slate-800 shadow-sm transition group"
                >
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  </span>
                  <div className="flex flex-col leading-none">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                      Bakiye
                    </span>
                    <span className="text-xs font-bold tabular-nums mt-0.5">
                      {formatTL(user.balance)}
                    </span>
                  </div>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="px-5 h-10 rounded-full bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm hover:shadow transition flex items-center"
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
          narrow ? 'max-w-[540px]' : 'max-w-[540px] md:max-w-6xl md:px-6'
        } ${showBottomNav ? 'pb-22 md:pb-12' : 'pb-10'}`}
      >
        {children}
      </div>

      {/* Masaüstü Alt Bilgi */}
      {!hideDesktopHeader && (
        <footer className="hidden md:block border-t border-slate-200/80 bg-white mt-auto">
          <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" variant="footer" className="w-7 h-7 rounded-lg" />
              <span className="font-bold text-slate-900">{siteName}</span>
              <span className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Güvenli Alışveriş &amp; Şeffaf Cüzdan Altyapısı
              </span>
            </div>
            <div className="flex items-center gap-5 font-medium">
              <Link to="/help" className="hover:text-slate-950 transition">
                Yardım Merkezi
              </Link>
              <Link to="/orders" className="hover:text-slate-950 transition">
                Siparişlerim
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
