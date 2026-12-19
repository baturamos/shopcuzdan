import React, { useEffect, useState } from 'react';
import { Loader2, Receipt } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import type { TransactionRecord } from '../types';
import { apiRequest } from '../utils/api';
import { formatDateTime, formatTL, getTransactionStatusLabel } from '../utils/format';
import { useToast } from '../context/ToastContext';

export const DepositRecordsPage: React.FC = () => {
  const [records, setRecords] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest<{ records: TransactionRecord[] }>('/api/wallet/deposit');
        setRecords(res.records ?? []);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Kayıtlar alınamadı.', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [showToast]);

  return (
    <AppShell narrow>
      <SubPageHeader title="Yükleme Kaydı" backTo="/profile" />

      <main className="p-3.5 md:px-0 space-y-2.5 flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#111827]" />
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <div className="w-16 h-16 rounded-full bg-white border border-gray-200/80 flex items-center justify-center">
              <Receipt className="w-7 h-7 text-gray-300" />
            </div>
            <p className="text-sm text-gray-500">Henüz yükleme kaydı bulunmuyor</p>
          </div>
        ) : (
          records.map((rec) => (
            <article
              key={rec.id}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-slate-300 transition space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-700">Yükleme Tutarı</span>
                <span className="text-base font-extrabold text-emerald-600 tabular-nums">
                  {formatTL(rec.amount)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <span className="text-gray-400">Zaman: {formatDateTime(rec.created_at)}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                    rec.status === 'approved'
                      ? 'bg-emerald-50 text-[#10B981]'
                      : rec.status === 'rejected'
                        ? 'bg-red-50 text-red-600'
                        : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {getTransactionStatusLabel(rec.status)}
                </span>
              </div>
            </article>
          ))
        )}
      </main>
    </AppShell>
  );
};
