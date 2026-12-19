import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSearch, Minus, Plus, Trash2, Loader2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import type { CartItem } from '../types';
import { apiRequest } from '../utils/api';
import { formatTL } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const CartPage: React.FC = () => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { refreshCartCount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fetchCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: CartItem[]; totalAmount: number }>('/api/cart');
      setItems(res.items ?? []);
      setTotalAmount(res.totalAmount ?? 0);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sepet yüklenemedi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void fetchCart();
  }, [fetchCart]);

  const updateQuantity = async (itemId: string, nextQty: number) => {
    try {
      await apiRequest('/api/cart', {
        method: 'PATCH',
        body: JSON.stringify({ itemId, quantity: nextQty }),
      });
      await Promise.all([fetchCart(), refreshCartCount()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sepet güncellenemedi.', 'error');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      await apiRequest(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
      });
      await Promise.all([fetchCart(), refreshCartCount()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ürün kaldırılamadı.', 'error');
    }
  };

  const handleCreateOrder = async () => {
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ fromCart: true }),
      });
      await refreshCartCount();
      showToast('Siparişiniz oluşturuldu', 'success');
      navigate('/orders');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sipariş oluşturulamadı.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell showBottomNav>
      <SubPageHeader title="Sepet" backTo="/" />

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#111827]" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
          <div className="w-20 h-20 rounded-full bg-gray-200/60 flex items-center justify-center mb-4">
            <FileSearch className="w-10 h-10 text-gray-400 stroke-[1.5]" />
          </div>
          <p className="text-sm font-medium text-gray-500">Sepet boş</p>
        </div>
      ) : (
        <main className="p-3.5 space-y-3 flex-1 pb-24">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] flex gap-3"
            >
              <img
                src={item.product.image_url}
                alt={item.product.title}
                className="w-20 h-20 rounded-xl object-cover bg-gray-100 shrink-0"
              />
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[13px] font-medium text-[#111827] leading-snug line-clamp-2">
                    {item.product.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Kaldır"
                    className="text-gray-400 hover:text-red-500 p-1 -mr-1 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between mt-2">
                  <span className="text-[14px] font-bold text-[#111827]">
                    {formatTL(item.product.price * item.quantity)}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-[#111827] hover:bg-gray-50"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-[#111827] hover:bg-gray-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Sabit Sipariş Özeti Barı */}
          <div className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-gray-200/80 px-4 py-3 flex items-center justify-between gap-3 z-20">
            <div>
              <p className="text-[11px] text-gray-500">Toplam Tutar</p>
              <p className="text-base font-extrabold text-[#111827]">{formatTL(totalAmount)}</p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleCreateOrder}
              className="px-6 h-11 rounded-full bg-[#111827] text-white text-sm font-semibold hover:bg-black active:scale-95 transition disabled:opacity-60"
            >
              {submitting ? 'Oluşturuluyor...' : 'Sipariş Oluştur'}
            </button>
          </div>
        </main>
      )}
    </AppShell>
  );
};
