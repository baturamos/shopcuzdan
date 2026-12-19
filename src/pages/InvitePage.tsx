import React, { useEffect, useState } from 'react';
import { Copy, Gift, Users } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';
import { BRAND_NAME } from '../config/brand';

export const InvitePage: React.FC = () => {
  const { user, settings } = useAuth();
  const { showToast } = useToast();
  const [invitedCount, setInvitedCount] = useState(0);
  const siteName = settings.site_name?.trim() || BRAND_NAME;

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest<{ invitedCount: number }>('/api/profile');
        setInvitedCount(res.invitedCount ?? 0);
      } catch {
        // ignore
      }
    })();
  }, []);

  const inviteCode = user?.invite_code ?? '';
  const inviteLink = `${window.location.origin}/register?code=${inviteCode}`;

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} kopyalandı`, 'success');
    } catch {
      showToast('Kopyalanamadı', 'error');
    }
  };

  return (
    <AppShell narrow>
      <SubPageHeader title="Davet Et" backTo="/profile" />

      <main className="p-4 md:px-0 space-y-4">
        <section className="rounded-3xl p-6 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] text-white text-center space-y-3 shadow-[0_12px_30px_rgba(15,23,42,0.16)] ring-1 ring-white/10">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-white/10 flex items-center justify-center">
            <Gift className="w-6 h-6 text-emerald-400" />
          </div>
          <h2 className="text-lg font-bold">Arkadaşlarını {siteName}&apos;a Davet Et</h2>
          <p className="text-xs text-gray-300 leading-relaxed">
            Kişisel davet kodunuzu veya bağlantınızı paylaşarak arkadaşlarınızın platforma hızla
            katılmasını sağlayın.
          </p>
        </section>

        <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-gray-400">Davet Kodunuz</p>
              <p className="text-xl font-extrabold font-mono text-[#111827] tracking-wider mt-0.5">
                {inviteCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText('Davet kodu', inviteCode)}
              className="px-4 h-9 rounded-lg border border-[#2563EB] text-[#2563EB] text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-50 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              Kopyala
            </button>
          </div>

          <div className="pt-3 border-t border-gray-100 space-y-2">
            <p className="text-xs text-gray-400">Davet Bağlantınız</p>
            <div className="flex items-center gap-2 bg-[#F5F6F8] rounded-xl p-2.5">
              <span className="text-xs text-gray-600 truncate flex-1 font-mono">{inviteLink}</span>
              <button
                type="button"
                onClick={() => copyText('Davet bağlantısı', inviteLink)}
                className="px-3 h-7 rounded-md bg-[#2563EB] text-white text-xs font-medium shrink-0"
              >
                Kopyala
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-gray-600">
              <Users className="w-4 h-4 text-gray-400" />
              Davet Edilen Üye Sayısı
            </span>
            <span className="font-bold text-[#111827]">{invitedCount}</span>
          </div>
        </section>
      </main>
    </AppShell>
  );
};
