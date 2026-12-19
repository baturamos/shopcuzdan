import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';
import type { User } from '../types';

export const AddressesPage: React.FC = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [shippingAddress, setShippingAddress] = useState(user?.shipping_address ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.shipping_address) {
      setShippingAddress(user.shipping_address);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (shippingAddress.trim().length < 5) {
      showToast('Lütfen geçerli bir teslimat adresi girin.', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ user: User; message: string }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'address',
          shippingAddress: shippingAddress.trim(),
        }),
      });
      setUser(res.user);
      showToast(res.message || 'Adres kaydedildi.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Adres kaydedilemedi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell narrow>
      <SubPageHeader title="Gönderim Adresim" backTo="/profile" />

      <main className="p-4 md:px-0 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="w-4 h-4" />
              <span>Teslimat Adresi</span>
            </div>
            <textarea
              rows={4}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Ad Soyad, Mahalle, Sokak, Bina/Daire No, İlçe / İl ve iletişim telefonunuzu yazın..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none resize-none transition"
            />
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[#FF6000] text-white font-semibold text-sm hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition disabled:opacity-60"
          >
            {saving ? 'Kaydediliyor...' : 'Adresi Kaydet'}
          </button>
        </form>
      </main>
    </AppShell>
  );
};
