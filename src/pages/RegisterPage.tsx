import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Gift, KeyRound, Lock, Phone } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND_NAME } from '../config/brand';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [payPassword, setPayPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(searchParams.get('code') ?? '');
  const [submitting, setSubmitting] = useState(false);

  const { loginWithToken, settings } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const siteName = settings.site_name?.trim() || BRAND_NAME;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password || !payPassword) {
      showToast('Lütfen zorunlu tüm alanları doldurun.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({
          username: username.trim(),
          password,
          payPassword,
          inviteCode: inviteCode.trim() || undefined,
        }),
      });
      loginWithToken(res.token, res.user);
      showToast('Kayıt başarılı! Hoş geldiniz.', 'success');
      navigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Kayıt olunamadı.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell narrow hideDesktopHeader bgClass="bg-gradient-to-b from-slate-100/80 to-[#F4F6F9]">
      <div className="flex-1 flex flex-col justify-center px-5 py-8">
        <div className="flex flex-col items-center text-center mb-6">
          <BrandLogo size="lg" variant="auth" className="mb-3" />
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{siteName}</h1>
          <p className="text-xs text-slate-500 mt-1">Hemen ücretsiz hesabınızı oluşturun</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-7 shadow-[0_12px_36px_rgba(15,23,42,0.06)] border border-slate-200/80 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">Kayıt Ol</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Alışveriş ve cüzdan işlemleri için bilgilerinizi belirleyin
            </p>
          </div>

          <div className="space-y-3.5">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Telefon Numarası veya Kullanıcı Adı
              </span>
              <div className="mt-1.5 flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-[#FF6000] focus-within:ring-2 focus-within:ring-[#FF6000]/20 transition">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Örn: 05551234567 veya kullanici1"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Giriş Şifresi</span>
              <div className="mt-1.5 flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-[#FF6000] focus-within:ring-2 focus-within:ring-[#FF6000]/20 transition">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Ödeme / Çekim Şifresi</span>
              <div className="mt-1.5 flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-[#FF6000] focus-within:ring-2 focus-within:ring-[#FF6000]/20 transition">
                <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="password"
                  value={payPassword}
                  onChange={(e) => setPayPassword(e.target.value)}
                  placeholder="En az 4 karakter (para çekiminde kullanılır)"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Davet Kodu <span className="text-slate-400 font-normal">(Opsiyonel)</span>
              </span>
              <div className="mt-1.5 flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-[#FF6000] focus-within:ring-2 focus-within:ring-[#FF6000]/20 transition">
                <Gift className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Varsa davet kodunu girin"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent uppercase"
                />
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-[#FF6000] text-white font-semibold text-sm hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition disabled:opacity-60"
          >
            {submitting ? 'Kayıt Oluşturuluyor...' : 'Kayıt Ol'}
          </button>

          <div className="text-center text-xs text-slate-500 pt-1">
            Zaten hesabınız var mı?{' '}
            <Link to="/login" className="font-semibold text-[#FF6000] hover:underline">
              Giriş Yap
            </Link>
          </div>
        </form>
      </div>
    </AppShell>
  );
};
