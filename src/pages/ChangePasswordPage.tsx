import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';

export const ChangePasswordPage: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast('Lütfen mevcut ve yeni şifrenizi girin.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Yeni şifre en az 6 karakter olmalıdır.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Yeni şifreler birbiriyle eşleşmiyor.', 'error');
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'change-password',
          currentPassword,
          newPassword,
        }),
      });
      showToast('Giriş şifreniz güncellendi.', 'success');
      navigate('/profile');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Şifre değiştirilemedi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell narrow>
      <SubPageHeader title="Şifre Değiştir" backTo="/profile" />

      <main className="p-4 md:px-0">
        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Mevcut Şifre</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Mevcut giriş şifrenizi girin"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Yeni Şifre</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="En az 6 karakter"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Yeni Şifre Tekrar</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Yeni şifrenizi tekrar girin"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
              />
            </label>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[#FF6000] text-white font-semibold text-sm hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition disabled:opacity-60"
          >
            {saving ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
          </button>
        </form>
      </main>
    </AppShell>
  );
};
