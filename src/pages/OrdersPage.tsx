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
      {/* Üst Başlık */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-100">
        <div className="h-13 flex items-center justify-center px-4">
          <h1 className="text-[16px] font-semibold text-[#111827]">Sipariş Geçmişi</h1>
        </div>

        {/* Yatay 5 Sekme */}
        <div className="flex items-center overflow-x-auto no-scrollbar border-t border-gray-100 px-1">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative shrink-0 flex-1 min-w-fit px-3 py-2.5 text-[12.5px] whitespace-nowrap transition ${
                  isActive
                    ? 'font-bold text-[#111827]'
                    : 'font-medium text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#111827]" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="p-3.5 space-y-3 flex-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#111827]" />
            <span className="text-xs">Siparişler yükleniyor...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <div className="w-16 h-16 rounded-full bg-white border border-gray-200/80 flex items-center justify-center">
              <ClipboardList className="w-8 h-8 text-gray-300" />
            </div>
            <p className="text-sm text-gray-500">Bu kategoride sipariş bulunmuyor</p>
          </div>
        ) : (
          orders.map((order) => {
            const isPayable = order.status === 'pending' || order.status === 'repurchase';
            const isCancellable = order.status === 'pending';
            const isBusy = busyId === order.id;

            return (
              <article
                key={order.id}
                className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-3"
              >
                {/* Üst Satır */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100 text-[11.5px]">
                  <span className="font-mono font-medium text-gray-600 truncate">
                    {order.order_no}
                  </span>
                  <span className="text-gray-400 shrink-0">
                    {formatDateTime(order.created_at)}
                  </span>
                </div>

                {/* Orta Alan */}
                <div className="flex gap-3">
                  <div className="w-20 h-20 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                    {order.product?.image_url && (
                      <img
                        src={order.product.image_url}
                        alt={order.product.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <h3 className="text-[13.5px] font-medium text-[#111827] leading-snug line-clamp-2">
                      {order.product?.title ?? 'Ürün'}
                    </h3>
                    <div className="space-y-0.5 mt-1">
                      <p className="text-[14px] font-bold text-[#111827]">
                        {formatTL(order.total_price)}{' '}
                        <span className="text-xs font-semibold text-gray-500">
                          x{order.quantity}
                        </span>
                      </p>
                      <p className="text-[12px] text-gray-500">
                        Durum:{' '}
                        <span
                          className={`font-semibold ${
                            order.status === 'completed'
                              ? 'text-[#10B981]'
                              : order.status === 'cancelled'
                                ? 'text-gray-400'
                                : 'text-[#111827]'
                          }`}
                        >
                          {getOrderStatusLabel(order.status)}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Alt Butonlar */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-50">
                  {isPayable && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePay(order.id)}
                      className="px-4 h-8 rounded-full border border-[#111827] bg-[#111827] text-white text-xs font-semibold hover:bg-black active:scale-95 transition disabled:opacity-50"
                    >
                      {isBusy ? 'İşleniyor...' : 'Öde'}
                    </button>
                  )}
                  {isCancellable && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCancel(order.id)}
                      className="px-4 h-8 rounded-full border border-gray-300 text-gray-700 text-xs font-medium hover:bg-gray-50 active:scale-95 transition disabled:opacity-50"
                    >
                      İptal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className="px-4 h-8 rounded-full border border-gray-300 text-[#111827] text-xs font-medium hover:bg-gray-50 active:scale-95 transition"
                  >
                    Detaylar
                  </button>
                </div>
              </article>
            );
          })
        )}
      </main>
    </AppShell>
  );
};
