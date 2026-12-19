import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Building2, ShieldAlert, ArrowUpRight, Info } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';
import { formatTL } from '../utils/format';

export const WithdrawPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [amount, setAmount] = useState('');
  const [payPassword, setPayPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const hasBank = Boolean(user?.bank_iban && user?.bank_name && user?.bank_holder_name);
  const balance = user?.balance ?? 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasBank) {
      showToast('Lütfen önce banka hesabınızı bağlayın.', 'error');
      navigate('/bank-bind');
      return;
    }

    const numAmount = Number(amount.replace(',', '.'));
    if (!Number.isFinite(numAmount) || numAmount < 50) {
      showToast("Minimum para çekme tutarı 50 TL'dir.", 'error');
      return;
    }
    if (!payPassword) {
      showToast('Lütfen para çekme şifrenizi girin.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({
          amount: numAmount,
          payPassword,
        }),
      });
      await refreshUser();
      showToast('Para çekme talebiniz oluşturuldu', 'success');
      navigate('/withdraw-records');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Para çekme talebi başarısız.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell narrow>
      <SubPageHeader
        title="Para Çekme"
        backTo="/profile"
        rightSlot={
          <Link
            to="/withdraw-records"
            className="text-xs font-bold text-neutral-700 hover:text-[#FF6000] transition"
          >
            Kayıtlar
          </Link>
        }
      />

      <main className="p-3.5 md:px-0 space-y-4 pb-8">
        <section className="relative overflow-hidden rounded-[26px] p-6 bg-[#0E0F13] text-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.55)] border border-white/10">
          <div className="pointer-events-none absolute -top-20 -right-16 w-52 h-52 rounded-full bg-emerald-500/20 blur-[80px]" />
          <div className="relative z-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-400 font-semibold">
                Çekilebilir Bakiye
              </p>
              <p className="text-3xl sm:text-[34px] font-black tracking-tight mt-2 leading-none tabular-nums">
                {formatTL(balance)}
              </p>
            </div>
            {balance >= 50 && (
              <button
                type="button"
                onClick={() => setAmount(String(balance))}
                className="px-3.5 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition"
              >
                Tümünü Seç
              </button>
            )}
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="bg-white rounded-[24px] p-5 border border-neutral-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.06)] space-y-5">
            <div>
              <span className="text-xs font-semibold text-neutral-700">Bağlı Banka Hesabı</span>
              {hasBank ? (
                <Link
                  to="/bank-bind"
                  className="mt-2 flex items-center justify-between gap-3 bg-neutral-50 border border-neutral-200/80 rounded-2xl px-4 py-3.5 hover:border-neutral-300 hover:bg-neutral-100/60 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-white border border-neutral-200/80 text-neutral-700 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-950 truncate">
                        {user?.bank_name} · {user?.bank_holder_name}
                      </p>
                      <p className="text-[11.5px] font-mono text-neutral-500 truncate mt-0.5">
                        {user?.bank_iban}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </Link>
              ) : (
                <Link
                  to="/bank-bind"
                  className="mt-2 flex items-center justify-between gap-3 bg-amber-50/80 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3.5 text-xs font-semibold hover:bg-amber-100/60 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Bağlı banka hesabı yok — Şimdi bağla</span>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </Link>
              )}
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-neutral-700">Para Çekme Tutarı (TL)</span>
              <input
                type="number"
                step="0.01"
                min="50"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="En az 50,00 TL"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-neutral-200 bg-neutral-50/60 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/15 text-sm font-semibold text-neutral-950 placeholder:text-neutral-400 outline-none transition tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-neutral-700">Para Çekme Şifresi</span>
              <input
                type="password"
                value={payPassword}
                onChange={(e) => setPayPassword(e.target.value)}
                placeholder="Ödeme şifrenizi girin"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-neutral-200 bg-neutral-50/60 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/15 text-sm text-neutral-950 placeholder:text-neutral-400 outline-none transition"
              />
            </label>

            <div className="pt-3.5 border-t border-neutral-100 space-y-2 text-xs tabular-nums">
              <div className="flex items-center justify-between text-neutral-500">
                <span>İşlem Ücreti</span>
                <span className="font-bold text-emerald-600">{formatTL(0)} (Ücretsiz)</span>
              </div>
              <div className="flex items-center justify-between text-neutral-500">
                <span>Tahmini Aktarım Süresi</span>
                <span className="font-semibold text-neutral-900">T+1 İş Günü</span>
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={submitting}
            className="btn-luxury w-full h-12 rounded-2xl bg-[#FF6000] text-white font-bold text-sm hover:bg-[#E55600] shadow-[0_10px_24px_-8px_rgba(255,96,0,0.6)] flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <span>{submitting ? 'İşleniyor...' : 'Para Çekme Talebi Oluştur'}</span>
            {!submitting && <ArrowUpRight className="w-4 h-4" />}
          </button>
        </form>

        <section className="bg-white rounded-2xl p-4 border border-neutral-200/70 text-xs text-neutral-500 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-neutral-800">
            <Info className="w-3.5 h-3.5 text-neutral-500" />
            <span>Bilgilendirme</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 leading-relaxed">
            <li>Para çekme talepleri T+1 iş günü içinde bağlı IBAN hesabınıza aktarılır.</li>
            <li>Minimum para çekme tutarı 50 TL&apos;dir.</li>
            <li>Güvenlik gereği günde en fazla 5 adet çekim talebi oluşturabilirsiniz.</li>
          </ol>
        </section>
      </main>
    </AppShell>
  );
};
