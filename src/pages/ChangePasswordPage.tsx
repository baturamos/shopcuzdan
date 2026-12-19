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
    <AppShell>
      <SubPageHeader title="Şifre Değiştir" backTo="/profile" />

      <main className="p-4">
        <form onSubmit={handleSubmit} className="space-y-5">
          <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-5">
            <label className="block">
              <span className="text-xs font-medium text-gray-600">Mevcut Şifre</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Mevcut giriş şifrenizi girin"
                className="mt-1.5 w-full pb-2.5 text-sm border-b border-gray-200 focus:border-[#111827] outline-none bg-transparent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Yeni Şifre</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="En az 6 karakter"
                className="mt-1.5 w-full pb-2.5 text-sm border-b border-gray-200 focus:border-[#111827] outline-none bg-transparent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Yeni Şifre Tekrar</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Yeni şifrenizi tekrar girin"
                className="mt-1.5 w-full pb-2.5 text-sm border-b border-gray-200 focus:border-[#111827] outline-none bg-transparent"
              />
            </label>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[#111827] text-white font-semibold text-sm hover:bg-black transition disabled:opacity-60"
          >
            {saving ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
          </button>
        </form>
      </main>
    </AppShell>
  );
};
