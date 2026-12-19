import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Loader2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import type { Order } from '../types';
import { apiRequest } from '../utils/api';
import { formatDateTime, formatTL, getOrderStatusLabel } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TABS = [
  { key: 'all', label: 'Tümü' },
  { key: 'pending', label: 'Beklemede' },
  { key: 'completed', label: 'Tamamlandı' },
  { key: 'repurchase', label: 'Yeniden Satın Al' },
  { key: 'cancelled', label: 'İptal' },
] as const;

export const OrdersPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fetchOrders = useCallback(
    async (status: string) => {
      setLoading(true);
      try {
        const res = await apiRequest<{ orders: Order[] }>(
          `/api/orders?status=${encodeURIComponent(status)}`
        );
        setOrders(res.orders ?? []);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Siparişler yüklenemedi.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void fetchOrders(activeTab);
  }, [activeTab, fetchOrders]);

  const handlePay = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await apiRequest('/api/orders', {
        method: 'PATCH',
        body: JSON.stringify({ orderId, action: 'pay' }),
      });
      showToast('Satın alma başarılı', 'center-success');
      await Promise.all([fetchOrders(activeTab), refreshUser()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ödeme yapılamadı.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await apiRequest('/api/orders', {
        method: 'PATCH',
        body: JSON.stringify({ orderId, action: 'cancel' }),
      });
      showToast('Sipariş iptal edildi', 'default');
      await fetchOrders(activeTab);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sipariş iptal edilemedi.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell showBottomNav>
      {/* Üst Başlık & Sekmeler */}
      <header className="sticky top-0 md:static z-20 bg-white/95 md:bg-transparent backdrop-blur-md md:backdrop-blur-none border-b border-slate-200/70 md:border-none md:pt-6">
        <div className="h-14 md:h-auto flex items-center justify-center md:justify-between px-4 md:px-0 md:pb-4">
          <h1 className="text-[16px] md:text-xl font-bold text-slate-900 tracking-tight">
            Sipariş Geçmişi
          </h1>
          <span className="hidden md:inline-block text-xs text-slate-500">
            Toplam {orders.length} kayıt
          </span>
        </div>

        {/* Yatay 5 Sekme */}
        <div className="flex items-center overflow-x-auto no-scrollbar border-t border-slate-100 md:border md:border-slate-200/80 md:bg-white md:rounded-2xl px-1 md:p-1">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative shrink-0 flex-1 min-w-fit px-3 py-2.5 md:py-2 md:rounded-xl text-[12.5px] whitespace-nowrap transition ${
                  isActive
                    ? 'font-bold text-slate-900 md:bg-[#FF6000] md:text-white'
                    : 'font-medium text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="md:hidden absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#FF6000]" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="p-3.5 md:px-0 md:pt-4 flex-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-slate-900" />
            <span className="text-xs">Siparişler yükleniyor...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400 gap-3">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center">
              <ClipboardList className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">Bu kategoride sipariş bulunmuyor</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {orders.map((order) => {
              const isPayable = order.status === 'pending' || order.status === 'repurchase';
              const isCancellable = order.status === 'pending';
              const isBusy = busyId === order.id;

              return (
                <article
                  key={order.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-sm transition space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Üst Satır */}
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 text-[11.5px]">
                      <span className="font-mono font-semibold text-slate-700 truncate">
                        {order.order_no}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {formatDateTime(order.created_at)}
                      </span>
                    </div>

                    {/* Orta Alan */}
                    <div className="flex gap-3.5">
                      <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200/60 overflow-hidden shrink-0">
                        {order.product?.image_url && (
                          <img
                            src={order.product.image_url}
                            alt={order.product.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <h3 className="text-[13.5px] font-semibold text-slate-900 leading-snug line-clamp-2">
                          {order.product?.title ?? 'Ürün'}
                        </h3>
                        <div className="flex items-end justify-between gap-2 mt-2">
                          <p className="text-[15px] font-extrabold text-slate-900 tabular-nums">
                            {formatTL(order.total_price)}{' '}
                            <span className="text-xs font-semibold text-slate-500">
                              x{order.quantity}
                            </span>
                          </p>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              order.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : order.status === 'cancelled'
                                  ? 'bg-slate-100 text-slate-500'
                                  : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {getOrderStatusLabel(order.status)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Alt Butonlar */}
                  <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-slate-100">
                    {isPayable && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handlePay(order.id)}
                        className="px-4 h-8 rounded-full bg-[#FF6000] text-white text-xs font-semibold hover:bg-[#E55600] active:scale-95 transition disabled:opacity-50"
                      >
                        {isBusy ? 'İşleniyor...' : 'Öde'}
                      </button>
                    )}
                    {isCancellable && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleCancel(order.id)}
                        className="px-4 h-8 rounded-full border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 active:scale-95 transition disabled:opacity-50"
                      >
                        İptal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="px-4 h-8 rounded-full border border-slate-200 text-slate-900 text-xs font-semibold hover:bg-slate-50 active:scale-95 transition"
                    >
                      Detaylar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </AppShell>
  );
};
