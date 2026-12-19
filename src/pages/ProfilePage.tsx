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
      {/* Üst Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-100 h-13 px-3 flex items-center justify-between">
        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Yenile"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100 transition"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
        </button>

        <h1 className="text-[16px] font-semibold text-[#111827]">Kişisel Merkez</h1>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Ayarlar Menüsü"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100 transition"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      <main className="p-3.5 space-y-3.5">
        {/* Kullanıcı Özet Kartı */}
        <section className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
          <div className="flex items-start gap-3.5">
            <BrandLogo size="lg" />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[15px] font-bold text-[#111827] truncate">
                  {user?.username ?? '-'}
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold shrink-0">
                  <Crown className="w-3 h-3" />
                  VIP {user?.vip_level ?? 0}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <p className="text-[11px] text-gray-400">Bakiye</p>
                  <p className="text-[17px] font-extrabold text-[#111827] leading-tight mt-0.5">
                    {formatTL(user?.balance ?? 0)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400">İşlemdeki Tutar</p>
                  <p className="text-[14px] font-semibold text-gray-700 leading-tight mt-1">
                    {formatTL(user?.pending_balance ?? 0)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                <span className="text-gray-500">
                  İtibar Puanları:{' '}
                  <strong className="text-[#111827]">{user?.reputation_score ?? 100}</strong>
                </span>
                <span className="text-gray-400 font-mono text-[11px]">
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
            className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] flex items-center justify-center gap-2.5 hover:bg-gray-50 active:scale-[0.98] transition"
          >
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-[#10B981] flex items-center justify-center">
              <ArrowDownToLine className="w-5 h-5" />
            </span>
            <span className="text-sm font-bold text-[#111827]">Yükleme</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/withdraw')}
            className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] flex items-center justify-center gap-2.5 hover:bg-gray-50 active:scale-[0.98] transition"
          >
            <span className="w-9 h-9 rounded-xl bg-gray-100 text-[#111827] flex items-center justify-center">
              <ArrowUpFromLine className="w-5 h-5" />
            </span>
            <span className="text-sm font-bold text-[#111827]">Para Çekme</span>
          </button>
        </section>

        {/* Gruplu Menü Listesi */}
        {menuGroups.map((group, groupIdx) => (
          <section
            key={groupIdx}
            className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] overflow-hidden divide-y divide-gray-100"
          >
            {group.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-gray-50/80 active:bg-gray-100/70 transition text-left"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-[18px] h-[18px] text-[#111827]/80" />
                    <span className="text-[14px] font-medium text-[#111827]">{item.label}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              );
            })}
          </section>
        ))}
      </main>

      {/* Sağ Yan Ayarlar Çekmecesi */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-[78%] max-w-[320px] bg-white h-full shadow-2xl flex flex-col">
            <div className="h-14 px-4 border-b border-gray-100 flex items-center justify-between">
              <span className="text-sm font-bold text-[#111827]">Ayarlar</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-[#111827]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 divide-y divide-gray-100">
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
                    className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-[#111827]">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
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
                  <span className="text-sm font-semibold">Çıkış</span>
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
