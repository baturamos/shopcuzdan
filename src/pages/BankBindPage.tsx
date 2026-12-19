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
    <AppShell>
      <SubPageHeader title="Banka Hesabı Bağlama" backTo="/profile" />

      <main className="p-4 space-y-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#111827]">Banka Hesabı Bağlama:</h2>
          <p className="text-xs text-gray-500 mt-1">Lütfen doğru bilgileri girin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-5">
            <label className="block">
              <span className="text-xs font-medium text-gray-600">Yatırımcı Adı</span>
              <input
                type="text"
                value={bankHolderName}
                onChange={(e) => setBankHolderName(e.target.value)}
                placeholder="Adınızı girin"
                className="mt-1.5 w-full pb-2.5 text-sm text-[#111827] placeholder:text-gray-400 border-b border-gray-200 focus:border-[#111827] outline-none transition bg-transparent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Banka Adı</span>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Banka adını girin"
                className="mt-1.5 w-full pb-2.5 text-sm text-[#111827] placeholder:text-gray-400 border-b border-gray-200 focus:border-[#111827] outline-none transition bg-transparent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Hesap IBAN Numarası</span>
              <input
                type="text"
                value={bankIban}
                onChange={(e) => setBankIban(e.target.value.toUpperCase())}
                placeholder="Hesap numarası girin"
                className="mt-1.5 w-full pb-2.5 text-sm font-mono text-[#111827] placeholder:font-sans placeholder:text-gray-400 border-b border-gray-200 focus:border-[#111827] outline-none transition bg-transparent uppercase"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[#111827] text-white font-semibold text-sm hover:bg-black active:scale-[0.99] transition disabled:opacity-60"
          >
            {saving ? 'Kaydediliyor...' : 'Banka Hesabını Bağla'}
          </button>
        </form>

        {/* Uyarı Kartı */}
        <section className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-1.5">
          <h3 className="text-sm font-bold text-[#111827]">Uyarı</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            Lütfen gerçek hesap bilgilerini doğru bir şekilde girin. Yanlış bilgilerden kaynaklanan
            kayıplardan sorumlu değiliz.
          </p>
        </section>
      </main>
    </AppShell>
  );
};
