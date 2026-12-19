import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, FileText, ShoppingCart, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const { cartCount } = useAuth();

  const items = [
    { path: '/', label: 'Ana Sayfa', icon: Home },
    { path: '/orders', label: 'Sipariş', icon: FileText },
    { path: '/cart', label: 'Sepet', icon: ShoppingCart, badge: cartCount },
    { path: '/profile', label: 'Benim', icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(15,23,42,0.05)] z-30">
      <div className="max-w-[540px] mx-auto grid grid-cols-4 h-16 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                isActive ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <span
                className={`relative px-3 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-slate-900/8' : ''
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span
                className={`text-[10.5px] leading-none ${
                  isActive ? 'font-bold text-slate-900' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
