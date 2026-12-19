import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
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
    <AppShell>
      <SubPageHeader
        title="Para Çekme"
        backTo="/profile"
        rightSlot={
          <Link
            to="/withdraw-records"
            className="text-xs font-medium text-[#111827] hover:underline"
          >
            Kayıtlar
          </Link>
        }
      />

      <main className="p-3.5 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-5">
            {/* Bağlı Banka Hesabı */}
            <div>
              <span className="text-xs font-medium text-gray-600">Bağlı Banka Hesabı</span>
              {hasBank ? (
                <Link
                  to="/bank-bind"
                  className="mt-2 flex items-center justify-between gap-2 bg-[#F5F6F8] rounded-xl px-3.5 py-3 hover:bg-gray-200/60 transition"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#111827] truncate">
                      {user?.bank_name} · {user?.bank_holder_name}
                    </p>
                    <p className="text-[11.5px] font-mono text-gray-500 truncate mt-0.5">
                      {user?.bank_iban}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                </Link>
              ) : (
                <Link
                  to="/bank-bind"
                  className="mt-2 flex items-center justify-between bg-amber-50 border border-amber-200/80 text-amber-800 rounded-xl px-3.5 py-3 text-xs font-semibold"
                >
                  <span>Bağlı banka hesabı yok — Şimdi bağla</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {/* Para Çekme Tutarı */}
            <label className="block">
              <span className="text-xs font-medium text-gray-600">Para Çekme Tutarı</span>
              <input
                type="number"
                step="0.01"
                min="50"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Para çekme tutarı girin"
                className="mt-1.5 w-full pb-2.5 text-sm text-[#111827] placeholder:text-gray-400 border-b border-gray-200 focus:border-[#111827] outline-none bg-transparent"
              />
            </label>

            {/* Para Çekme Şifresi */}
            <label className="block">
              <span className="text-xs font-medium text-gray-600">Para Çekme Şifresi</span>
              <input
                type="password"
                value={payPassword}
                onChange={(e) => setPayPassword(e.target.value)}
                placeholder="Para çekme şifresi girin"
                className="mt-1.5 w-full pb-2.5 text-sm text-[#111827] placeholder:text-gray-400 border-b border-gray-200 focus:border-[#111827] outline-none bg-transparent"
              />
            </label>

            {/* Salt Okunur Özet */}
            <div className="pt-2 border-t border-gray-100 space-y-2 text-sm">
              <div className="flex items-center justify-between text-gray-600">
                <span>Bakiye</span>
                <span className="font-bold text-[#111827]">{formatTL(user?.balance ?? 0)}</span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Hizmet Ücreti</span>
                <span className="font-semibold text-[#111827]">{formatTL(0)}</span>
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-[#111827] text-white font-semibold text-sm hover:bg-black active:scale-[0.99] transition disabled:opacity-60"
          >
            {submitting ? 'İşleniyor...' : 'Para Çek'}
          </button>
        </form>

        {/* Alt Not Alanı */}
        <section className="px-1.5 pt-1 text-xs text-gray-500 space-y-1.5">
          <h3 className="font-semibold text-gray-600">Not</h3>
          <ol className="list-decimal list-inside space-y-1 leading-relaxed">
            <li>Para çekme T+1 gün içinde hesabınıza geçer</li>
            <li>Minimum para çekme tutarı 50 TL&apos;dir</li>
            <li>Güvenlik gereği günde en fazla 5 kez para çekebilirsiniz.</li>
          </ol>
        </section>
      </main>
    </AppShell>
  );
};
