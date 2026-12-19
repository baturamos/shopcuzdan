import React, { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';

export const BankBindPage: React.FC = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [bankHolderName, setBankHolderName] = useState(user?.bank_holder_name ?? '');
  const [bankName, setBankName] = useState(user?.bank_name ?? '');
  const [bankIban, setBankIban] = useState(user?.bank_iban ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setBankHolderName(user.bank_holder_name ?? '');
      setBankName(user.bank_name ?? '');
      setBankIban(user.bank_iban ?? '');
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankHolderName.trim() || !bankName.trim() || !bankIban.trim()) {
      showToast('Lütfen tüm banka bilgilerini eksiksiz girin.', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ user: User; message: string }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'bank-bind',
          bankHolderName: bankHolderName.trim(),
          bankName: bankName.trim(),
          bankIban: bankIban.trim(),
        }),
      });
      setUser(res.user);
      showToast(res.message || 'Banka hesabınız kaydedildi.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Banka hesabı kaydedilemedi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell narrow>
      <SubPageHeader title="Banka Hesabı Bağlama" backTo="/profile" />

      <main className="p-4 md:px-0 space-y-4">
        <div>
          <h2 className="text-[16px] font-bold text-slate-900">Banka Hesabı Bağlama</h2>
          <p className="text-xs text-slate-500 mt-0.5">Lütfen doğru ve güncel bilgilerinizi girin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Yatırımcı Adı</span>
              <input
                type="text"
                value={bankHolderName}
                onChange={(e) => setBankHolderName(e.target.value)}
                placeholder="Adınızı ve soyadınızı girin"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Banka Adı</span>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Banka adını girin"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Hesap IBAN Numarası</span>
              <input
                type="text"
                value={bankIban}
                onChange={(e) => setBankIban(e.target.value.toUpperCase())}
                placeholder="TR00 0000 0000 0000 0000 0000 00"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 outline-none transition uppercase"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[#FF6000] text-white font-semibold text-sm hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition disabled:opacity-60"
          >
            {saving ? 'Kaydediliyor...' : 'Banka Hesabını Bağla'}
          </button>
        </form>

        {/* Uyarı Kartı */}
        <section className="bg-white/80 rounded-2xl p-4 border border-slate-200/80 space-y-1.5">
          <h3 className="text-xs font-bold text-slate-800">Güvenlik Uyarısı</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Lütfen gerçek hesap bilgilerini doğru bir şekilde girin. Yanlış bilgilerden kaynaklanan
            kayıplardan sorumlu değiliz.
          </p>
        </section>
      </main>
    </AppShell>
  );
};
