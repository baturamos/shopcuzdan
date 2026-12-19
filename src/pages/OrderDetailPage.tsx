import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import type { Order } from '../types';
import { apiRequest } from '../utils/api';
import { formatDateTime, formatTL, getOrderStatusLabel } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ order: Order; balance: number }>(
        `/api/orders?id=${encodeURIComponent(id)}`
      );
      setOrder(res.order);
      setBalance(res.balance);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sipariş detayı alınamadı.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  const handlePayNow = async () => {
    if (!order) return;
    setPaying(true);
    try {
      await apiRequest('/api/orders', {
        method: 'PATCH',
        body: JSON.stringify({ orderId: order.id, action: 'pay' }),
      });
      showToast('Satın alma başarılı', 'center-success');
      await Promise.all([fetchDetail(), refreshUser()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ödeme tamamlanamadı.', 'error');
    } finally {
      setPaying(false);
    }
  };

  return (
    <AppShell>
      <SubPageHeader title="Sipariş Detayları" backTo="/orders" />

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#111827]" />
        </div>
      ) : !order ? (
        <div className="p-6 text-center text-sm text-gray-500">Sipariş bulunamadı.</div>
      ) : (
        <main className="p-3.5 space-y-3">
          {/* Sipariş Numarası & Durum */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100 flex items-center justify-between text-xs">
            <div>
              <p className="text-gray-400">Sipariş No</p>
              <p className="font-mono font-semibold text-[#111827] mt-0.5">{order.order_no}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">
                {formatDateTime(order.created_at)}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                order.status === 'completed'
                  ? 'bg-emerald-50 text-[#10B981]'
                  : order.status === 'cancelled'
                    ? 'bg-gray-100 text-gray-500'
                    : 'bg-amber-50 text-amber-700'
              }`}
            >
              {getOrderStatusLabel(order.status)}
            </span>
          </div>

          {/* Ürün Özeti Kartı */}
          <section className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
            <h2 className="text-sm font-bold text-[#111827]">Ürün Özeti</h2>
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
                <p className="text-[13.5px] font-medium text-[#111827] leading-snug line-clamp-2">
                  {order.product?.title ?? 'Ürün'}
                </p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs font-medium text-gray-500">x{order.quantity}</span>
                  <span className="text-[15px] font-bold text-[#111827]">
                    {formatTL(order.total_price)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Fiyat Dökümü Kartı */}
          <section className="bg-white rounded-2xl p-4 border border-gray-100 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-gray-600">
              <span>Ürün Fiyatı</span>
              <span className="font-medium text-[#111827]">{formatTL(order.original_price)}</span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Kargo</span>
              <span className="font-medium text-[#111827]">{formatTL(order.shipping_fee)}</span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>İndirimli Fiyat</span>
              <span className="font-medium text-[#10B981]">
                {order.discount_amount > 0 ? `-${formatTL(order.discount_amount)}` : formatTL(0)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2.5 border-t border-gray-100">
              <span className="font-bold text-[#111827]">Toplam Fiyat</span>
              <span className="text-base font-extrabold text-[#111827]">
                {formatTL(order.total_price)}
              </span>
            </div>
          </section>

          {/* Bakiye Özeti Kartı */}
          <section className="bg-white rounded-2xl p-4 border border-gray-100 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-gray-600">
              <span>Bakiye</span>
              <span className="font-semibold text-[#111827]">{formatTL(balance)}</span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Bakiye Öde</span>
              <span className="font-bold text-[#111827]">
                {order.status === 'completed' ? formatTL(order.total_price) : formatTL(0)}
              </span>
            </div>
          </section>

          {(order.status === 'pending' || order.status === 'repurchase') && (
            <div className="pt-2">
              <button
                type="button"
                disabled={paying}
                onClick={handlePayNow}
                className="w-full h-12 rounded-full bg-[#111827] text-white font-semibold text-sm hover:bg-black active:scale-[0.99] transition disabled:opacity-60"
              >
                {paying ? 'Ödeme Yapılıyor...' : `Bakiye ile Öde (${formatTL(order.total_price)})`}
              </button>
            </div>
          )}
        </main>
      )}
    </AppShell>
  );
};
