import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Phone } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND_NAME, BRAND_TAGLINE } from '../config/brand';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { loginWithToken, settings } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const siteName = settings.site_name?.trim() || BRAND_NAME;
  const siteTagline = settings.site_tagline?.trim() || BRAND_TAGLINE;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      showToast('Lütfen telefon/kullanıcı adı ve şifrenizi girin.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ username: username.trim(), password }),
      });
      loginWithToken(res.token, res.user);
      showToast('Hoş geldiniz!', 'success');
      navigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Giriş yapılamadı.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell narrow hideDesktopHeader bgClass="bg-gradient-to-b from-slate-100/80 to-[#F4F6F9]">
      <div className="flex-1 flex flex-col justify-center px-5 py-10">
        <div className="flex flex-col items-center text-center mb-8">
          <BrandLogo size="lg" variant="auth" className="mb-3.5" />
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{siteName}</h1>
          <p className="text-xs text-slate-500 mt-1">{siteTagline}</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-7 shadow-[0_12px_36px_rgba(15,23,42,0.06)] border border-slate-200/80 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">Giriş Yap</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hesabınıza erişmek için bilgilerinizi girin
            </p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Telefon Numarası veya Kullanıcı Adı
              </span>
              <div className="mt-1.5 flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900/10 transition">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Telefon veya kullanıcı adınızı girin"
                  autoComplete="username"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Giriş Şifresi</span>
              <div className="mt-1.5 flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900/10 transition">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Giriş şifrenizi girin"
                  autoComplete="current-password"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="text-slate-400 hover:text-slate-600 transition"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 active:scale-[0.99] shadow-sm transition disabled:opacity-60"
          >
            {submitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </button>

          <div className="text-center text-xs text-slate-500 pt-1">
            Henüz hesabınız yok mu?{' '}
            <Link to="/register" className="font-semibold text-blue-600 hover:underline">
              Kayıt Ol
            </Link>
          </div>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-800 transition">
            ← Ana Sayfaya Dön
          </Link>
        </div>
      </div>
    </AppShell>
  );
};
