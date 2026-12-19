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
  ArrowUpRight,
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
    showToast('Hesap bilgileri guncellendi', 'default');
  };

  const handleSupport = () => {
    const url = settings.support_url || 'https://wa.me/905550000000';
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleLogout = () => {
    setDrawerOpen(false);
    logout();
    showToast('Oturum kapatildi', 'default');
    navigate('/login');
  };

  const handleCopyCode = () => {
    if (!user?.invite_code) return;
    navigator.clipboard?.writeText(user.invite_code);
    setCopied(true);
    showToast('Davet kodu kopyalandi', 'success');
    setTimeout(() => setCopied(false), 1800);
  };

  const fullName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
  const displayName = fullName || user?.username || 'Uye';
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'U';

  const menuGroups = [
    {
      title: 'Alisveris & Bildirimler',
      items: [
        {
          label: 'Bildirimler',
          sub: 'Kampanya ve hesap duyurulari',
          icon: Bell,
          onClick: () => navigate('/notifications'),
        },
        {
          label: 'Siparislerim',
          sub: 'Aktif ve gecmis siparis takibi',
          icon: FileText,
          onClick: () => navigate('/orders'),
        },
      ],
    },
    {
      title: 'Finans & Oduller',
      items: [
        {
          label: 'Para Cekme Kayitlari',
          sub: 'Hesabiniza aktarilan tutarlar',
          icon: History,
          onClick: () => navigate('/withdraw-records'),
        },
        {
          label: 'Yukleme Kaydi',
          sub: 'Cuzdan bakiye yukleme gecmisi',
          icon: Receipt,
          onClick: () => navigate('/deposit-records'),
        },
        {
          label: 'Fon Kayitlari',
          sub: 'Tum bakiye hareketleri',
          icon: BookOpen,
          onClick: () => navigate('/fund-logs'),
        },
        {
          label: 'Davet Et & Kazan',
          sub: 'Arkadaslarini davet et, avantaj kazan',
          icon: Gift,
          onClick: () => navigate('/invite'),
        },
      ],
    },
    {
      title: 'Destek',
      items: [
        {
          label: 'Musteri Hizmetleri',
          sub: 'Canli destek hattina baglan',
          icon: Headphones,
          onClick: handleSupport,
        },
        {
          label: 'Yardim Merkezi',
          sub: 'Sikca sorulan sorular',
          icon: HelpCircle,
          onClick: () => navigate('/help'),
        },
      ],
    },
  ];

  const drawerItems = [
    {
      label: 'Banka karti bagla',
      icon: CreditCard,
      onClick: () => navigate('/bank-bind'),
    },
    {
      label: 'Gonderim adresim',
      icon: MapPin,
      onClick: () => navigate('/addresses'),
    },
    {
      label: 'Sifre degistir',
      icon: Lock,
      onClick: () => navigate('/change-password'),
    },
    {
      label: 'Odeme sifresini degistir',
      icon: KeyRound,
      onClick: () => navigate('/change-pay-password'),
    },
  ];

  return (
    <AppShell showBottomNav>
      <header className="md:hidden sticky top-0 z-20 bg-white/85 backdrop-blur-xl border-b border-neutral-200/70 h-14 px-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Yenile"
          className="w-9 h-9 rounded-xl bg-neutral-100/80 flex items-center justify-center text-neutral-800 hover:bg-neutral-200/70 transition"
        >
          <RefreshCw className={`w-4.5 h-4.5 ${refreshing ? 'animate-spin' : ''}`} />
        </button>

        <h1 className="text-[15px] font-extrabold text-neutral-950 tracking-tight">Hesabim & Cuzdan</h1>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Ayarlar Menusu"
          className="w-9 h-9 rounded-xl bg-neutral-100/80 flex items-center justify-center text-neutral-800 hover:bg-neutral-200/70 transition"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>
      </header>

      <div className="hidden md:flex items-center justify-between pt-7 pb-3">
        <div>
          <h1 className="text-2xl font-black text-neutral-950 tracking-tight">Hesabim & Cuzdan</h1>
          <p className="text-xs text-neutral-500 mt-1 font-medium">
            Cuzdan bakiyeniz, hizli finans islemleriniz ve hesap ayarlariniz
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="h-10 px-4 rounded-xl bg-white border border-neutral-200/90 text-xs font-bold text-neutral-700 hover:border-neutral-300 hover:text-neutral-950 flex items-center gap-2 shadow-2xs transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-luxury h-10 px-5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold flex items-center gap-2 shadow-sm"
          >
            <Settings className="w-3.5 h-3.5" />
            Hesap Ayarlari
          </button>
        </div>
      </div>

      <main className="p-3.5 md:px-0 md:pt-3 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-4">
          <section className="relative overflow-hidden rounded-[28px] p-6 sm:p-7 bg-[#0E0F13] text-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.55)] border border-white/10">
            <div className="pointer-events-none absolute -top-24 -right-20 w-64 h-64 rounded-full bg-[#FF6000]/25 blur-[90px]" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-white/[0.06] blur-[80px]" />

            <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 text-white font-black text-base flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-bold text-white truncate leading-tight">
                      {displayName}
                    </p>
                    <p className="text-xs text-neutral-400 truncate mt-0.5">
                      {fullName ? `@${user?.username}` : 'Dogrulanmis Uye'}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/25 text-[11px] font-bold shrink-0">
                  <Crown className="w-3.5 h-3.5" />
                  VIP {user?.vip_level ?? 0}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-400 font-semibold">
                    Kullanilabilir Bakiye
                  </p>
                  <p className="text-3xl sm:text-[34px] font-black text-white tracking-tight leading-none mt-2 tabular-nums">
                    {formatTL(user?.balance ?? 0)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white/[0.05] rounded-2xl px-3.5 py-3 border border-white/[0.08]">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                      Islemdeki Tutar
                    </p>
                    <p className="text-sm font-bold text-neutral-200 mt-1 tabular-nums">
                      {formatTL(user?.pending_balance ?? 0)}
                    </p>
                  </div>
                  <div className="bg-white/[0.05] rounded-2xl px-3.5 py-3 border border-white/[0.08]">
                    <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                      Itibar Puani
                    </p>
                    <p className="text-sm font-bold text-emerald-400 mt-1 flex items-center gap-1 tabular-nums">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {user?.reputation_score ?? 100}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-4 border-t border-white/10 text-xs">
                <span className="text-neutral-400 font-medium">Davet Kodunuz</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold bg-white/10 hover:bg-white/15 text-white px-3 py-1.5 rounded-lg border border-white/10 transition"
                >
                  <span>{user?.invite_code || '-'}</span>
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-neutral-300" />
                  )}
                </button>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate('/deposit')}
              className="group luxury-card rounded-2xl p-4 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#FF6000] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_-6px_rgba(255,96,0,0.6)]">
                  <ArrowDownToLine className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <span className="text-sm font-bold text-neutral-950 block leading-tight group-hover:text-[#FF6000] transition-colors">
                    Bakiye Yukle
                  </span>
                  <span className="text-[11px] text-neutral-500 block mt-0.5 truncate">Aninda ekle</span>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-neutral-300 group-hover:text-[#FF6000] transition shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/withdraw')}
              className="group luxury-card rounded-2xl p-4 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-neutral-950 text-white flex items-center justify-center shrink-0">
                  <ArrowUpFromLine className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <span className="text-sm font-bold text-neutral-950 block leading-tight group-hover:text-neutral-700 transition-colors">
                    Para Cek
                  </span>
                  <span className="text-[11px] text-neutral-500 block mt-0.5 truncate">Bankaya aktar</span>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-neutral-300 group-hover:text-neutral-900 transition shrink-0" />
            </button>
          </section>

          <div className="rounded-2xl bg-white border border-neutral-200/80 p-4 flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6000] border border-orange-200/60 flex items-center justify-center shrink-0">
                <Sparkles className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-neutral-950 truncate">VIP Ayricaliklarini Kesfet</p>
                <p className="text-[11px] text-neutral-500 truncate">Oncelikli onay ve ozel firsatlar</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/deposit')}
              className="px-3.5 h-8 rounded-lg bg-neutral-950 hover:bg-[#FF6000] text-white text-[11px] font-bold shrink-0 transition"
            >
              Yukselt
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {menuGroups.map((group) => (
            <section
              key={group.title}
              className="bg-white rounded-[24px] border border-neutral-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.06)] overflow-hidden"
            >
              <div className="px-5 py-3 border-b border-neutral-100">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-400">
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
                      className="group w-full px-5 py-3.5 flex items-center justify-between hover:bg-neutral-50/90 active:bg-neutral-100/70 transition text-left"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-700 group-hover:bg-[#FF6000]/10 group-hover:text-[#FF6000] flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="w-4 h-4 stroke-[1.9]" />
                        </span>
                        <div className="min-w-0">
                          <span className="text-[13.5px] font-semibold text-neutral-900 group-hover:text-neutral-950 transition-colors block truncate">
                            {item.label}
                          </span>
                          <span className="text-[11.5px] text-neutral-500 block truncate">
                            {item.sub}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-neutral-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end animate-modal-backdrop">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-[84%] max-w-[360px] bg-white h-full shadow-2xl flex flex-col">
            <div className="h-16 px-5 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-800 flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </span>
                <span className="text-sm font-bold text-neutral-950">Hesap Ayarlari</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-600 transition"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="flex-1 p-3 space-y-1 overflow-y-auto">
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
                    className="group w-full px-3.5 py-3 rounded-xl flex items-center justify-between hover:bg-neutral-50 transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-700 group-hover:bg-[#FF6000]/10 group-hover:text-[#FF6000] flex items-center justify-center transition-colors">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-[13.5px] font-semibold text-neutral-800 group-hover:text-neutral-950 transition-colors">
                        {item.label}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-neutral-600 transition" />
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-neutral-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-11 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs flex items-center justify-center gap-2 transition"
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
