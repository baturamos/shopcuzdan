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
  const { loginWithToken } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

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
    <AppShell bgClass="bg-[#F5F6F8]">
      <div className="flex-1 flex flex-col justify-center px-5 py-10">
        <div className="flex flex-col items-center text-center mb-8">
          <BrandLogo size="lg" className="mb-3" />
          <h1 className="text-2xl font-extrabold text-[#111827] tracking-tight">{BRAND_NAME}</h1>
          <p className="text-xs text-gray-500 mt-1">{BRAND_TAGLINE}</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Giriş Yap</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Hesabınıza erişmek için bilgilerinizi girin
            </p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-gray-600">
                Telefon Numarası veya Kullanıcı Adı
              </span>
              <div className="mt-1.5 flex items-center gap-2 border-b border-gray-200 focus-within:border-[#111827] pb-2 transition">
                <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Telefon veya kullanıcı adınızı girin"
                  autoComplete="username"
                  className="w-full text-sm text-[#111827] placeholder:text-gray-400 outline-none bg-transparent"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Giriş Şifresi</span>
              <div className="mt-1.5 flex items-center gap-2 border-b border-gray-200 focus-within:border-[#111827] pb-2 transition">
                <Lock className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Giriş şifrenizi girin"
                  autoComplete="current-password"
                  className="w-full text-sm text-[#111827] placeholder:text-gray-400 outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-[#111827] text-white font-semibold text-sm hover:bg-black active:scale-[0.99] transition disabled:opacity-60"
          >
            {submitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </button>

          <div className="text-center text-xs text-gray-500 pt-1">
            Henüz hesabınız yok mu?{' '}
            <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
              Kayıt Ol
            </Link>
          </div>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-gray-400 hover:text-gray-600">
            Ana Sayfaya Dön
          </Link>
        </div>
      </div>
    </AppShell>
  );
};
