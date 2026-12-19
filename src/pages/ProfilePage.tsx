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
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatTL } from '../utils/format';

export const ProfilePage: React.FC = () => {
  const { user, settings, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const handleCopyCode = () => {
    if (!user?.invite_code) return;
    navigator.clipboard?.writeText(user.invite_code);
    setCopied(true);
    showToast('Davet kodu kopyalandı', 'success');
    setTimeout(() => setCopied(false), 1800);
  };

  const fullName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
  const displayName = fullName || user?.username || 'Üye';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('') || 'U';

  const menuGroups = [
    {
      title: 'Alışveriş & Bildirimler',
      items: [
        {
          label: 'Bildirimler',
          sub: 'Kampanya ve hesap duyuruları',
          icon: Bell,
          badgeBg: 'bg-orange-50 text-[#FF6000] ring-1 ring-orange-200/70',
          onClick: () => navigate('/notifications'),
        },
        {
          label: 'Siparişlerim',
          sub: 'Aktif ve geçmiş sipariş takibi',
          icon: FileText,
          badgeBg: 'bg-blue-50 text-blue-600 ring-1 ring-blue-200/70',
          onClick: () => navigate('/orders'),
        },
      ],
    },
    {
      title: 'Finans & Ödüller',
      items: [
        {
          label: 'Para Çekme Kayıtları',
          sub: 'Hesabınıza aktarılan tutarlar',
          icon: History,
          badgeBg: 'bg-purple-50 text-purple-600 ring-1 ring-purple-200/70',
          onClick: () => navigate('/withdraw-records'),
        },
        {
          label: 'Yükleme Kaydı',
          sub: 'Cüzdan bakiye yükleme geçmişi',
          icon: Receipt,
          badgeBg: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70',
          onClick: () => navigate('/deposit-records'),
        },
        {
          label: 'Fon Kayıtları',
          sub: 'Tüm bakiye hareketleri',
          icon: BookOpen,
          badgeBg: 'bg-cyan-50 text-cyan-600 ring-1 ring-cyan-200/70',
          onClick: () => navigate('/fund-logs'),
        },
        {
          label: 'Davet Et & Kazan',
          sub: 'Arkadaşlarını davet et, avantaj kazan',
          icon: Gift,
          badgeBg: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/70',
          onClick: () => navigate('/invite'),
        },
      ],
    },
    {
      title: 'Destek',
      items: [
        {
          label: 'Müşteri Hizmetleri',
          sub: 'Canlı destek hattına bağlan',
          icon: Headphones,
          badgeBg: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70',
          onClick: handleSupport,
        },
        {
          label: 'Yardım Merkezi',
          sub: 'Sıkça sorulan sorular',
          icon: HelpCircle,
          badgeBg: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70',
          onClick: () => navigate('/help'),
        },
      ],
    },
  ];

  const drawerItems = [
    {
      label: 'Banka kartı bağla',
      icon: CreditCard,
      color: 'bg-orange-50 text-[#FF6000]',
      onClick: () => navigate('/bank-bind'),
    },
    {
      label: 'Gönderim adresim',
      icon: MapPin,
      color: 'bg-blue-50 text-blue-600',
      onClick: () => navigate('/addresses'),
    },
    {
      label: 'Şifre değiştir',
      icon: Lock,
      color: 'bg-purple-50 text-purple-600',
      onClick: () => navigate('/change-password'),
    },
    {
      label: 'Ödeme şifresini değiştir',
      icon: KeyRound,
      color: 'bg-emerald-50 text-emerald-600',
      onClick: () => navigate('/change-pay-password'),
    },
  ];

  return (
    <AppShell showBottomNav>
      {/* Mobil Üst Bar */}
      <header className="md:hidden sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-200/70 h-14 px-3 flex items-center justify-between">
        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Yenile"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-800 hover:bg-orange-50 hover:text-[#FF6000] transition"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
        </button>

        <h1 className="text-[16px] font-extrabold text-neutral-900 tracking-tight">Kişisel Merkez</h1>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Ayarlar Menüsü"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-800 hover:bg-orange-50 hover:text-[#FF6000] transition"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Masaüstü Başlık Çubuğu */}
      <div className="hidden md:flex items-center justify-between pt-7 pb-3">
        <div>
          <h1 className="text-2xl font-black text-neutral-950 tracking-tight">Kişisel Merkez</h1>
          <p className="text-xs text-neutral-500 mt-1 font-medium">
            Cüzdan bakiyeniz, hızlı finans işlemleriniz ve hesap ayarlarınız
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="h-10 px-4 rounded-xl bg-white border border-neutral-200 text-xs font-bold text-neutral-700 hover:border-[#FF6000] hover:text-[#FF6000] flex items-center gap-2 shadow-2xs transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-luxury relative h-10 px-5 rounded-xl bg-gradient-to-r from-[#FF6000] to-[#FF7A00] hover:from-[#E55600] hover:to-[#FF6000] text-white text-xs font-extrabold flex items-center gap-2 shadow-[0_8px_20px_-6px_rgba(255,96,0,0.55)]"
          >
            <Settings className="w-3.5 h-3.5" />
            Hesap Ayarları
          </button>
        </div>
      </div>

      <main className="p-3.5 md:px-0 md:pt-3 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sol Kolon: Lüks Cüzdan Kartı & Hızlı İşlemler */}
        <div className="lg:col-span-5 space-y-4">
          <section className="relative overflow-hidden rounded-[28px] p-6 sm:p-7 bg-[#111216] text-white shadow-[0_24px_54px_-18px_rgba(15,23,42,0.5)] border border-white/10">
            <div className="pointer-events-none absolute -top-20 -right-20 w-60 h-60 rounded-full bg-[#FF6000]/35 blur-[80px] animate-float-slow" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-amber-400/20 blur-[80px] animate-float-reverse" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:20px_20px] opacity-35" />

            <div className="relative z-10 space-y-6">
              {/* Üst Profil Satırı (Temiz Avatar + VIP Rozeti) */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#FF6000] via-[#FF7A00] to-[#FFB703] text-white font-black text-lg flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(255,96,0,0.65)] ring-2 ring-white/20 shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base sm:text-lg font-extrabold text-white truncate leading-tight">
                      {displayName}
                    </p>
                    <p className="text-xs text-neutral-400 truncate mt-0.5">
                      {fullName ? `@${user?.username}` : 'Doğrulanmış Üye'}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-400/20 to-[#FF6000]/25 text-amber-300 border border-amber-400/30 text-xs font-extrabold shrink-0">
                  <Crown className="w-3.5 h-3.5" />
                  VIP {user?.vip_level ?? 0}
                </span>
              </div>

              {/* Bakiye Kutuları */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                  <p className="text-[11px] text-neutral-300 font-semibold">Kullanılabilir Bakiye</p>
                  <p className="text-xl sm:text-2xl font-black text-white leading-tight mt-1.5 tabular-nums">
                    {formatTL(user?.balance ?? 0)}
                  </p>
                </div>
                <div className="bg-white/6 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                  <p className="text-[11px] text-neutral-300 font-semibold">İşlemdeki Tutar</p>
                  <p className="text-lg sm:text-xl font-extrabold text-orange-200 leading-tight mt-2 tabular-nums">
                    {formatTL(user?.pending_balance ?? 0)}
                  </p>
                </div>
              </div>

              {/* Alt İtibar & Davet Kodu Satırı */}
              <div className="flex items-center justify-between gap-2 pt-3.5 border-t border-white/10 text-xs">
                <span className="inline-flex items-center gap-1.5 text-neutral-300 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  İtibar Puanı:{' '}
                  <strong className="text-emerald-400 font-extrabold">
                    {user?.reputation_score ?? 100}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded-lg border border-white/10 transition"
                >
                  <span>Kod: {user?.invite_code || '-'}</span>
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-neutral-300" />
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* 2'li Canlı Finans İşlem Kartları */}
          <section className="grid grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/deposit')}
              className="group luxury-card rounded-2xl p-4 flex items-center gap-3.5 text-left"
            >
              <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF6000] to-[#FF8500] text-white shadow-[0_8px_18px_-4px_rgba(255,96,0,0.45)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ArrowDownToLine className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <span className="text-sm font-extrabold text-neutral-950 block leading-tight group-hover:text-[#FF6000] transition-colors">
                  Bakiye Yükle
                </span>
                <span className="text-[11px] text-neutral-500 block mt-0.5">Anında cüzdana ekle</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/withdraw')}
              className="group luxury-card rounded-2xl p-4 flex items-center gap-3.5 text-left"
            >
              <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_8px_18px_-4px_rgba(16,185,129,0.4)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ArrowUpFromLine className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <span className="text-sm font-extrabold text-neutral-950 block leading-tight group-hover:text-emerald-600 transition-colors">
                  Para Çekme
                </span>
                <span className="text-[11px] text-neutral-500 block mt-0.5">Banka hesabına aktar</span>
              </div>
            </button>
          </section>

          {/* VIP Bilgi Şeridi */}
          <div className="rounded-2xl bg-gradient-to-r from-[#FFF3EC] to-amber-50/70 border border-orange-200/70 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-white text-[#FF6000] shadow-xs flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-neutral-900">VIP Ayrıcalıklarını Keşfet</p>
                <p className="text-[11px] text-neutral-600">Daha hızlı onay ve özel fırsatlar</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/deposit')}
              className="px-3.5 h-8 rounded-lg bg-[#FF6000] hover:bg-[#E55600] text-white text-[11px] font-extrabold shrink-0 transition"
            >
              Yükselt
            </button>
          </div>
        </div>

        {/* Sağ Kolon: Renkli & Kategorili Menü Grupları */}
        <div className="lg:col-span-7 space-y-4">
          {menuGroups.map((group) => (
            <section
              key={group.title}
              className="bg-white rounded-3xl border border-neutral-200/80 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.08)] overflow-hidden"
            >
              <div className="px-5 py-3 bg-neutral-50/80 border-b border-neutral-100">
                <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                  {group.title}
                </h2>
              </div>
              <div className="divide-y divide-neutral-100">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="group w-full px-5 py-4 flex items-center justify-between hover:bg-orange-50/40 active:bg-orange-50/70 transition text-left"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${item.badgeBg}`}
                        >
                          <Icon className="w-4.5 h-4.5" />
                        </span>
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-neutral-900 group-hover:text-[#FF6000] transition-colors block truncate">
                            {item.label}
                          </span>
                          <span className="text-[11px] text-neutral-500 block truncate">
                            {item.sub}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-[#FF6000] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>

      {/* Sağ Yan Ayarlar Çekmecesi */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end animate-modal-backdrop">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-[84%] max-w-[360px] bg-white h-full shadow-2xl flex flex-col">
            <div className="hb-rainbow-bar" />
            <div className="h-16 px-5 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#FFF3EC] text-[#FF6000] flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </span>
                <span className="text-sm font-extrabold text-neutral-900">Hesap Ayarları</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 p-3 space-y-1.5 overflow-y-auto">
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
                    className="group w-full px-3.5 py-3.5 rounded-2xl flex items-center justify-between hover:bg-neutral-50 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.color}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-bold text-neutral-800 group-hover:text-[#FF6000] transition-colors">
                        {item.label}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-[#FF6000] transition" />
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-neutral-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-11 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-extrabold text-xs flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Oturumu Kapat</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </AppShell>
  );
};
