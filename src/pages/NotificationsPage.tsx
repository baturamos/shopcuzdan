import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Info } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { BRAND_NAME } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import type { FundLog } from '../types';
import { apiRequest } from '../utils/api';
import { formatDateTime, formatFundChange } from '../utils/format';

export const NotificationsPage: React.FC = () => {
  const { settings } = useAuth();
  const siteName = settings.site_name?.trim() || BRAND_NAME;
  const [recentLogs, setRecentLogs] = useState<FundLog[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest<{ logs: FundLog[] }>('/api/wallet/fund-logs');
        setRecentLogs((res.logs ?? []).slice(0, 10));
      } catch {
        // ignore
      }
    })();
  }, []);

  return (
    <AppShell narrow>
      <SubPageHeader title="Bildirimler" backTo="/profile" />

      <main className="p-3.5 md:px-0 space-y-2.5">
        <article className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex gap-3">
          <span className="w-9 h-9 rounded-full bg-blue-50 text-[#FF6000] flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </span>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">{siteName}&apos;a Hoş Geldiniz</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Güvenli alışveriş ve hızlı bakiye çekimi için Kişisel Merkez menüsünden banka
              hesabınızı ve gönderim adresinizi kaydetmeyi unutmayın.
            </p>
          </div>
        </article>

        {recentLogs.length === 0 ? (
          <div className="text-center py-10 text-xs text-gray-400 flex flex-col items-center gap-2">
            <Bell className="w-6 h-6 text-gray-300" />
            <span>Yeni işlem bildirimi bulunmuyor</span>
          </div>
        ) : (
          recentLogs.map((log) => (
            <article
              key={log.id}
              className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] flex gap-3"
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  log.change_amount >= 0
                    ? 'bg-emerald-50 text-[#10B981]'
                    : 'bg-gray-100 text-[#111827]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div className="space-y-0.5 flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#111827]">{log.description}</p>
                <p className="text-xs text-gray-500">
                  Değişim Tutarı: <strong>{formatFundChange(log.change_amount)} TL</strong>
                </p>
                <p className="text-[11px] text-gray-400">{formatDateTime(log.created_at)}</p>
              </div>
            </article>
          ))
        )}
      </main>
    </AppShell>
  );
};
