import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Menu,
  X,
  ChevronRight,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  FileText,
  History,
  Receipt,
  BookOpen,
  Gift,
  Headphones,
  HelpCircle,
  CreditCard,
  MapPin,
  Lock,
  KeyRound,
  LogOut,
  Crown,
  Settings,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatTL } from '../utils/format';

export const ProfilePage: React.FC = () => {
  const { user, settings, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
    showToast('Hesap bilgileri güncellendi', 'default');
  };

  const handleSupport = () => {
    const url = settings.support_url || 'https://wa.me/905550000000';
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleLogout = () => {
    setDrawerOpen(false);
    logout();
    showToast('Oturum kapatıldı', 'default');
    navigate('/login');
  };

  const fullName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();

  const menuGroups = [
    [
      { label: 'Bildirimler', icon: Bell, onClick: () => navigate('/notifications') },
      { label: 'Sipariş', icon: FileText, onClick: () => navigate('/orders') },
    ],
    [
      {
        label: 'Para Çekme Kayıtları',
        icon: History,
        onClick: () => navigate('/withdraw-records'),
      },
      {
        label: 'Yükleme Kaydı',
        icon: Receipt,
        onClick: () => navigate('/deposit-records'),
      },
      {
        label: 'Fon Kayıtları',
        icon: BookOpen,
        onClick: () => navigate('/fund-logs'),
      },
      { label: 'Davet Et', icon: Gift, onClick: () => navigate('/invite') },
    ],
    [
      { label: 'Müşteri Hizmetleri', icon: Headphones, onClick: handleSupport },
      { label: 'Yardım Merkezi', icon: HelpCircle, onClick: () => navigate('/help') },
    ],
  ];

  const drawerItems = [
    { label: 'Banka kartı bağla', icon: CreditCard, onClick: () => navigate('/bank-bind') },
    { label: 'Gönderim adresim', icon: MapPin, onClick: () => navigate('/addresses') },
    { label: 'Şifre değiştir', icon: Lock, onClick: () => navigate('/change-password') },
    {
      label: 'Ödeme şifresini değiştir',
      icon: KeyRound,
      onClick: () => navigate('/change-pay-password'),
    },
  ];

  return (
    <AppShell showBottomNav>
      {/* Mobil Üst Bar */}
      <header className="md:hidden sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/70 h-14 px-3 flex items-center justify-between">
        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Yenile"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-900 hover:bg-slate-100 transition"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
        </button>

        <h1 className="text-[16px] font-bold text-slate-900 tracking-tight">Kişisel Merkez</h1>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Ayarlar Menüsü"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-900 hover:bg-slate-100 transition"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Masaüstü Başlık Çubuğu */}
      <div className="hidden md:flex items-center justify-between pt-6 pb-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Kişisel Merkez</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cüzdan bakiyeniz, hızlı finans işlemleri ve hesap ayarlarınız
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="h-9 px-3.5 rounded-xl bg-white border border-slate-200/90 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="h-9 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5 transition"
          >
            <Settings className="w-3.5 h-3.5" />
            Hesap Ayarları
          </button>
        </div>
      </div>

      <main className="p-3.5 md:px-0 md:pt-3 grid grid-cols-1 md:grid-cols-[1.05fr_1fr] gap-4 items-start">
        {/* Sol Kolon: Cüzdan Kartı & Hızlı Finans İşlemleri */}
        <div className="space-y-3.5">
          {/* Premium Koyu Cüzdan Özet Kartı */}
          <section className="relative overflow-hidden rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] text-white shadow-[0_14px_34px_rgba(15,23,42,0.18)] ring-1 ring-white/10">
            <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 w-44 h-44 rounded-full bg-blue-500/15 blur-3xl" />

            <div className="relative flex items-start gap-3.5">
              <BrandLogo size="lg" variant="auth" className="ring-2 ring-white/20" />
              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold text-white truncate">
                      {fullName || user?.username || '-'}
                    </p>
                    {fullName && (
                      <p className="text-[11px] text-slate-400 truncate">@{user?.username}</p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30 text-[11px] font-bold shrink-0">
                    <Crown className="w-3 h-3" />
                    VIP {user?.vip_level ?? 0}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="bg-white/6 rounded-2xl p-3 ring-1 ring-white/10">
                    <p className="text-[11px] text-slate-300 font-medium">Kullanılabilir Bakiye</p>
                    <p className="text-[19px] sm:text-[21px] font-extrabold text-white leading-tight mt-1 tabular-nums">
                      {formatTL(user?.balance ?? 0)}
                    </p>
                  </div>
                  <div className="bg-white/6 rounded-2xl p-3 ring-1 ring-white/10">
                    <p className="text-[11px] text-slate-300 font-medium">İşlemdeki Tutar</p>
                    <p className="text-[15px] sm:text-[16px] font-bold text-slate-200 leading-tight mt-1.5 tabular-nums">
                      {formatTL(user?.pending_balance ?? 0)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-white/10 text-xs">
                  <span className="text-slate-300">
                    İtibar Puanı:{' '}
                    <strong className="text-emerald-400 font-bold">
                      {user?.reputation_score ?? 100}
                    </strong>
                  </span>
                  <span className="text-slate-300 font-mono text-[11px] bg-white/8 px-2 py-0.5 rounded-md">
                    Kod: {user?.invite_code}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 2'li Hızlı Finans Çubuğu */}
          <section className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate('/deposit')}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center justify-center gap-2.5 hover:border-emerald-300 hover:shadow-sm active:scale-[0.98] transition"
            >
              <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60 flex items-center justify-center">
                <ArrowDownToLine className="w-5 h-5" />
              </span>
              <div className="text-left">
                <span className="text-sm font-bold text-slate-900 block leading-tight">
                  Yükleme
                </span>
                <span className="text-[10.5px] text-slate-500">Bakiye ekle</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/withdraw')}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center justify-center gap-2.5 hover:border-slate-300 hover:shadow-sm active:scale-[0.98] transition"
            >
              <span className="w-10 h-10 rounded-xl bg-slate-100 text-slate-900 ring-1 ring-slate-200/80 flex items-center justify-center">
                <ArrowUpFromLine className="w-5 h-5" />
              </span>
              <div className="text-left">
                <span className="text-sm font-bold text-slate-900 block leading-tight">
                  Para Çekme
                </span>
                <span className="text-[10.5px] text-slate-500">Hesaba aktar</span>
              </div>
            </button>
          </section>
        </div>

        {/* Sağ Kolon: Gruplu Menü Listesi */}
        <div className="space-y-3.5">
          {menuGroups.map((group, groupIdx) => (
            <section
              key={groupIdx}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden divide-y divide-slate-100"
            >
              {group.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50/90 active:bg-slate-100/70 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-slate-100/80 text-slate-700 flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[14px] font-semibold text-slate-800">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                );
              })}
            </section>
          ))}
        </div>
      </main>

      {/* Sağ Yan Ayarlar Çekmecesi */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end animate-modal-backdrop">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-[80%] max-w-[340px] bg-white h-full shadow-2xl flex flex-col">
            <div className="h-15 px-5 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">Hesap Ayarları</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 divide-y divide-slate-100">
              {drawerItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      item.onClick();
                    }}
                    className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-slate-600" />
                      <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-red-50/70 transition text-left"
              >
                <div className="flex items-center gap-3 text-red-600">
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm font-semibold">Çıkış Yap</span>
                </div>
                <ChevronRight className="w-4 h-4 text-red-400" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </AppShell>
  );
};
