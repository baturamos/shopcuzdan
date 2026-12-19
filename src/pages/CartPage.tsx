import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSearch, Minus, Plus, Trash2, Loader2, ShieldCheck } from 'lucide-react';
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
        <div className="flex-1 flex items-center justify-center py-20 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-slate-900" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
          <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center mb-4">
            <FileSearch className="w-9 h-9 text-slate-300 stroke-[1.5]" />
          </div>
          <p className="text-sm font-semibold text-slate-700">Sepetiniz şu an boş</p>
          <p className="text-xs text-slate-400 mt-1">Ürünleri keşfederek sepetinize ekleyebilirsiniz</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-5 px-6 h-10 rounded-full bg-[#FF6000] text-white text-xs font-semibold hover:bg-[#E55600] transition"
          >
            Alışverişe Başla
          </button>
        </div>
      ) : (
        <main className="p-3.5 md:px-0 md:pt-3 flex-1 pb-24 md:pb-8 grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-4 items-start">
          {/* Sepet Ürünleri */}
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex gap-3.5"
              >
                <img
                  src={item.product.image_url}
                  alt={item.product.title}
                  className="w-20 h-20 rounded-xl object-cover bg-slate-100 border border-slate-200/60 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13.5px] font-semibold text-slate-900 leading-snug line-clamp-2">
                      {item.product.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void removeItem(item.id)}
                      aria-label="Kaldır"
                      className="text-slate-400 hover:text-red-500 p-1 -mr-1 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-2.5">
                    <span className="text-[15px] font-extrabold text-slate-900 tabular-nums">
                      {formatTL(item.product.price * item.quantity)}
                    </span>

                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-full p-0.5">
                      <button
                        type="button"
                        onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                        className="w-7 h-7 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-900 hover:bg-slate-100 transition"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                        className="w-7 h-7 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-900 hover:bg-slate-100 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Masaüstü Özet Kartı */}
          <aside className="hidden md:block sticky top-20 bg-white rounded-2xl p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Sipariş Özeti</h2>
            <div className="space-y-2 text-xs text-slate-600 pb-3 border-b border-slate-100 tabular-nums">
              <div className="flex justify-between">
                <span>Ürün Adedi</span>
                <span className="font-semibold text-slate-900">
                  {items.reduce((acc, i) => acc + i.quantity, 0)} adet
                </span>
              </div>
              <div className="flex justify-between">
                <span>Kargo</span>
                <span className="font-semibold text-emerald-600">Ücretsiz</span>
              </div>
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="text-sm font-bold text-slate-900">Toplam Tutar</span>
              <span className="text-xl font-extrabold text-slate-900">{formatTL(totalAmount)}</span>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleCreateOrder()}
              className="w-full h-12 rounded-full bg-[#FF6000] text-white text-sm font-semibold hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition disabled:opacity-60"
            >
              {submitting ? 'Oluşturuluyor...' : 'Sipariş Oluştur'}
            </button>
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              Güvenli cüzdan bakiyesi ile anında ödeme
            </p>
          </aside>

          {/* Mobil Sabit Sipariş Özeti Barı */}
          <div className="md:hidden fixed bottom-16 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-4 py-3 z-20">
            <div className="max-w-[540px] mx-auto flex items-center justify-between gap-3">
              <div className="tabular-nums">
                <p className="text-[11px] text-slate-500">Toplam Tutar</p>
                <p className="text-base font-extrabold text-slate-900">{formatTL(totalAmount)}</p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCreateOrder()}
                className="px-6 h-11 rounded-full bg-[#FF6000] text-white text-sm font-semibold hover:bg-[#E55600] active:scale-95 shadow-sm transition disabled:opacity-60"
              >
                {submitting ? 'Oluşturuluyor...' : 'Sipariş Oluştur'}
              </button>
            </div>
          </div>
        </main>
      )}
    </AppShell>
  );
};
