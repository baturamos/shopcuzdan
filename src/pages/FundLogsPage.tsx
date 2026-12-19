import React, { useEffect, useState } from 'react';
import { BookOpen, Loader2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import type { FundLog } from '../types';
import { apiRequest } from '../utils/api';
import { formatDateTime, formatFundChange, formatTL } from '../utils/format';
import { useToast } from '../context/ToastContext';

export const FundLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<FundLog[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest<{ logs: FundLog[] }>('/api/wallet/fund-logs');
        setLogs(res.logs ?? []);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ücret kayıtları alınamadı.', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [showToast]);

  return (
    <AppShell narrow>
      <SubPageHeader title="Ücret Kayıtları" backTo="/profile" />

      <main className="p-3.5 md:px-0 space-y-2.5 flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#111827]" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <div className="w-16 h-16 rounded-full bg-white border border-gray-200/80 flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-gray-300" />
            </div>
            <p className="text-sm text-gray-500">Henüz bakiye hareketi bulunmuyor</p>
          </div>
        ) : (
          logs.map((log) => {
            const isPositive = log.change_amount >= 0;
            return (
              <article
                key={log.id}
                className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-slate-300 transition space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 tabular-nums">
                  <p className="text-[14px] font-bold text-slate-900">
                    Değişim Tutarı{' '}
                    <span className={isPositive ? 'text-emerald-600' : 'text-red-600'}>
                      {formatFundChange(log.change_amount)} TL
                    </span>
                  </p>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Bakiye: {formatTL(log.balance_after)}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{log.description}</p>
                <p className="text-[11px] text-slate-400">{formatDateTime(log.created_at)}</p>
              </article>
            );
          })
        )}
      </main>
    </AppShell>
  );
};
