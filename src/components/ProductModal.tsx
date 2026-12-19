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
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200/70 animate-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <div className="aspect-[4/3] sm:aspect-square w-full bg-slate-100 overflow-hidden rounded-t-3xl">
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
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-slate-900/60 backdrop-blur-xs text-white flex items-center justify-center hover:bg-slate-900/80 transition"
          >
            <X className="w-4 h-4" />
          </button>
          {discountPct > 0 && (
            <span className="absolute top-3.5 left-3.5 bg-slate-900/90 backdrop-blur-xs text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
              %{discountPct} İndirim
            </span>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <span className="inline-block text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {product.category}
            </span>
            <h2 className="text-[17px] font-bold text-slate-900 leading-snug tracking-tight">
              {product.title}
            </h2>
            {product.description && (
              <p className="text-xs text-slate-600 leading-relaxed pt-1 whitespace-pre-line">
                {product.description}
              </p>
            )}
          </div>

          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="text-2xl font-extrabold text-slate-900">
              {formatTL(product.price)}
            </span>
            {product.old_price && product.old_price > product.price && (
              <span className="text-sm text-slate-400 line-through">
                {formatTL(product.old_price)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Adet</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-900 hover:bg-slate-100 active:scale-95 transition"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-6 text-center text-sm font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-900 hover:bg-slate-100 active:scale-95 transition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              Ücretsiz Kargo &amp; Güvenli Cüzdan Ödemesi
            </span>
            <span className="font-bold text-slate-900 tabular-nums shrink-0 ml-2">
              {formatTL(product.price * quantity)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={handleAddToCart}
              className="h-12 rounded-full border border-slate-900 text-slate-900 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-[0.98] transition disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" />
              {submitting === 'cart' ? 'Ekleniyor...' : 'Sepete Ekle'}
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={handleBuyNow}
              className="h-12 rounded-full bg-slate-900 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-slate-800 active:scale-[0.98] shadow-sm transition disabled:opacity-50"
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
