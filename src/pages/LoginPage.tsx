import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Phone, ShieldCheck, Zap, Gift, ArrowLeft } from 'lucide-react';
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
    <AppShell hideDesktopHeader bgClass="bg-[#F5F5F5]">
      <div className="hb-rainbow-bar fixed top-0 left-0 right-0 z-30" />

      <div className="flex-1 flex flex-col justify-center items-center px-4 py-10 md:py-14">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 bg-white rounded-3xl shadow-[0_20px_60px_-20px_rgba(255,96,0,0.22)] border border-orange-100 overflow-hidden">
          {/* Sol Turuncu Marka & Avantaj Paneli */}
          <div className="md:col-span-5 bg-gradient-to-br from-[#FF6000] via-[#FF7300] to-[#FF922B] text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
            <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-12 w-52 h-52 rounded-full bg-yellow-300/20 blur-2xl" />

            <div className="relative z-10 space-y-5">
              <BrandLogo size="lg" variant="auth" className="!border-white/30 shadow-md" />
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                  {siteName}
                </h1>
                <p className="text-xs sm:text-sm text-white/90 mt-1.5 font-medium leading-relaxed">
                  {siteTagline}
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-3 mt-8 hidden md:block">
              <div className="flex items-center gap-3 bg-white/15 backdrop-blur-xs rounded-2xl p-3 border border-white/15">
                <ShieldCheck className="w-5 h-5 shrink-0 text-white" />
                <div className="text-xs">
                  <p className="font-extrabold">Güvenli Cüzdan Altyapısı</p>
                  <p className="text-white/80 text-[11px]">Anlık bakiye ve şeffaf işlem takibi</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-white/15 backdrop-blur-xs rounded-2xl p-3 border border-white/15">
                <Zap className="w-5 h-5 shrink-0 text-white" />
                <div className="text-xs">
                  <p className="font-extrabold">Süper Fırsatlar &amp; VIP</p>
                  <p className="text-white/80 text-[11px]">Günün indirimleri ve özel seviye ödülleri</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-white/15 backdrop-blur-xs rounded-2xl p-3 border border-white/15">
                <Gift className="w-5 h-5 shrink-0 text-white" />
                <div className="text-xs">
                  <p className="font-extrabold">Davet Et &amp; Kazan</p>
                  <p className="text-white/80 text-[11px]">Arkadaşlarını davet ederek avantaj kazan</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sağ Giriş Formu */}
          <div className="md:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            {/* Hepsiburada Tarzı Sekmeler */}
            <div className="grid grid-cols-2 p-1 bg-neutral-100 rounded-xl mb-6">
              <div className="h-10 rounded-lg bg-white text-[#FF6000] font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-xs">
                Giriş Yap
              </div>
              <Link
                to="/register"
                className="h-10 rounded-lg text-neutral-600 hover:text-[#FF6000] font-bold text-xs sm:text-sm flex items-center justify-center transition"
              >
                Üye Ol
              </Link>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-neutral-900">Tekrar Hoş Geldiniz</h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Hesabınıza ve cüzdanınıza erişmek için bilgilerinizi girin
                </p>
              </div>

              <div className="space-y-4">
                <label className="block">
                  <span className="text-xs font-bold text-neutral-700">
                    Telefon Numarası veya Kullanıcı Adı
                  </span>
                  <div className="mt-1.5 flex items-center gap-2.5 h-12 px-3.5 rounded-xl border-2 border-neutral-200 bg-neutral-50/70 focus-within:bg-white focus-within:border-[#FF6000] focus-within:ring-4 focus-within:ring-[#FF6000]/10 transition">
                    <Phone className="w-4 h-4 text-[#FF6000] shrink-0" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Telefon veya kullanıcı adınızı girin"
                      autoComplete="username"
                      className="w-full text-sm text-neutral-900 placeholder:text-neutral-400 outline-none bg-transparent"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-neutral-700">Giriş Şifresi</span>
                  <div className="mt-1.5 flex items-center gap-2.5 h-12 px-3.5 rounded-xl border-2 border-neutral-200 bg-neutral-50/70 focus-within:bg-white focus-within:border-[#FF6000] focus-within:ring-4 focus-within:ring-[#FF6000]/10 transition">
                    <Lock className="w-4 h-4 text-[#FF6000] shrink-0" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Giriş şifrenizi girin"
                      autoComplete="current-password"
                      className="w-full text-sm text-neutral-900 placeholder:text-neutral-400 outline-none bg-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="text-neutral-400 hover:text-[#FF6000] transition"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-[#FF6000] hover:bg-[#E55600] text-white font-extrabold text-sm active:scale-[0.99] shadow-[0_8px_20px_-6px_rgba(255,96,0,0.55)] transition disabled:opacity-60"
              >
                {submitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
              </button>

              <div className="text-center text-xs text-neutral-500 pt-1">
                Henüz hesabınız yok mu?{' '}
                <Link to="/register" className="font-extrabold text-[#FF6000] hover:underline">
                  Hemen Üye Ol
                </Link>
              </div>
            </form>
          </div>
        </div>

        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 hover:text-[#FF6000] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Ana Sayfaya Dön
          </Link>
        </div>
      </div>
    </AppShell>
  );
};
