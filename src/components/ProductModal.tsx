import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Minus, Plus, ShoppingCart, Zap, ShieldCheck } from 'lucide-react';
import type { Product } from '../types';
import { formatTL } from '../utils/format';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose }) => {
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState<'cart' | 'buy' | null>(null);
  const { user, refreshCartCount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!product) return null;

  const discountPct =
    product.old_price && product.old_price > product.price
      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
      : 0;

  const handleAddToCart = async () => {
    if (!user) {
      onClose();
      navigate('/login');
      return;
    }
    setSubmitting('cart');
    try {
      await apiRequest('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity }),
      });
      await refreshCartCount();
      showToast('Ürün sepete eklendi', 'success');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sepete eklenemedi', 'error');
    } finally {
      setSubmitting(null);
    }
  };

  const handleBuyNow = async () => {
    if (!user) {
      onClose();
      navigate('/login');
      return;
    }
    setSubmitting('buy');
    try {
      const res = await apiRequest<{ order: { id: string } }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity }),
      });
      showToast('Sipariş oluşturuldu', 'success');
      onClose();
      navigate(`/orders/${res.order.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sipariş oluşturulamadı', 'error');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] bg-white rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <div className="aspect-square w-full bg-gray-100 overflow-hidden sm:rounded-t-3xl rounded-t-3xl">
            <img
              src={product.image_url}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition"
          >
            <X className="w-5 h-5" />
          </button>
          {discountPct > 0 && (
            <span className="absolute top-3 left-3 bg-[#111827] text-white text-xs font-semibold px-2.5 py-1 rounded-full">
              %{discountPct} İndirim
            </span>
          )}
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1">
            <span className="inline-block text-[11px] font-medium text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
              {product.category}
            </span>
            <h2 className="text-[17px] font-bold text-[#111827] leading-snug">{product.title}</h2>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-extrabold text-[#111827]">
              {formatTL(product.price)}
            </span>
            {product.old_price && product.old_price > product.price && (
              <span className="text-sm text-gray-400 line-through">
                {formatTL(product.old_price)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between bg-[#F5F6F8] rounded-2xl px-4 py-3">
            <span className="text-sm font-medium text-gray-700">Adet</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-[#111827] active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-6 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-[#111827] active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              Ücretsiz Kargo &amp; Güvenli Cüzdan Ödemesi
            </span>
            <span className="font-semibold text-[#111827]">
              Toplam: {formatTL(product.price * quantity)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={handleAddToCart}
              className="h-12 rounded-full border border-[#111827] text-[#111827] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gray-50 active:scale-[0.98] transition disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" />
              {submitting === 'cart' ? 'Ekleniyor...' : 'Sepete Ekle'}
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={handleBuyNow}
              className="h-12 rounded-full bg-[#111827] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-black active:scale-[0.98] transition disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              {submitting === 'buy' ? 'Oluşturuluyor...' : 'Hemen Satın Al'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
