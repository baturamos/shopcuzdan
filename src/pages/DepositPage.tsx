import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Loader2, X, Copy } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';
import { formatTL } from '../utils/format';

export const DepositPage: React.FC = () => {
  const { user, settings } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [amount, setAmount] = useState('');
  const [senderIban, setSenderIban] = useState(user?.bank_iban ?? '');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const bankName = settings.deposit_bank_name || 'Ziraat Bankası';
  const bankIban = settings.deposit_iban || 'TR45 0001 0012 3456 7890 1234 56';
  const accountHolder = settings.deposit_account_holder || 'ShopCüzdan Ticaret A.Ş.';

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label} kopyalandı`, 'success');
    } catch {
      showToast('Kopyalama başarısız oldu', 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Lütfen geçerli bir görsel dosyası seçin.', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('Görsel boyutu en fazla 4 MB olabilir.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? '');
      setPreviewUrl(dataUrl);
      setUploading(true);
      try {
        const res = await apiRequest<{ url: string }>('/api/wallet/upload-receipt', {
          method: 'POST',
          body: JSON.stringify({ dataUrl, fileName: file.name }),
        });
        setReceiptUrl(res.url);
        showToast('Ödeme makbuzu yüklendi', 'success');
      } catch (err) {
        setPreviewUrl('');
        setReceiptUrl('');
        showToast(err instanceof Error ? err.message : 'Makbuz yüklenemedi.', 'error');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount.replace(',', '.'));
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      showToast('Lütfen geçerli bir miktar girin.', 'error');
      return;
    }
    if (senderIban.trim().length < 10) {
      showToast('Lütfen geçerli bir gönderen IBAN numarası girin.', 'error');
      return;
    }
    if (!receiptUrl) {
      showToast('Lütfen ödeme makbuzunun fotoğrafını yükleyin.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          amount: numAmount,
          senderIban: senderIban.trim(),
          receiptUrl,
        }),
      });
      showToast('Yükleme talebiniz gönderildi', 'success');
      navigate('/deposit-records');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Talep gönderilemedi.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const bankRows = [
    { label: 'Banka Adı', value: bankName },
    { label: 'Banka IBAN Numarası', value: bankIban, mono: true },
    { label: 'Alıcı İsim', value: accountHolder },
  ];

  return (
    <AppShell narrow>
      <SubPageHeader
        title="Yükleme"
        backTo="/profile"
        rightSlot={
          <button
            type="button"
            onClick={() => navigate('/deposit-records')}
            className="text-xs font-semibold text-[#FF6000] hover:underline"
          >
            Kayıtlar
          </button>
        }
      />

      <main className="p-3.5 md:px-0 space-y-4">
        {/* Koyu Degrade Bakiye Kartı */}
        <section className="relative overflow-hidden rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] text-white shadow-[0_12px_30px_rgba(15,23,42,0.16)] ring-1 ring-white/10">
          <div className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-blue-500/20 blur-2xl" />
          <p className="text-xs text-slate-300 font-medium">Mevcut Bakiye</p>
          <p className="text-[28px] sm:text-[32px] font-extrabold tracking-tight mt-1 tabular-nums">
            {formatTL(user?.balance ?? 0)}
          </p>
        </section>

        {/* Beyaz Banka Bilgi Kartı */}
        <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] divide-y divide-slate-100">
          {bankRows.map((row) => (
            <div
              key={row.label}
              className="py-3 first:pt-0.5 last:pb-0.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">{row.label}</p>
                <p
                  className={`text-[13.5px] font-semibold text-slate-900 break-all mt-0.5 ${
                    row.mono ? 'font-mono text-[12.5px]' : ''
                  }`}
                >
                  {row.value}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy(row.label, row.value)}
                className="shrink-0 px-3 h-8 rounded-lg border border-blue-200 bg-blue-50/70 text-[#FF6000] text-xs font-semibold hover:bg-blue-100/70 active:scale-95 transition inline-flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                Kopyala
              </button>
            </div>
          ))}
        </section>

        {/* Fiş Kartı */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Ödeme Bildirimi &amp; Fiş</h2>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Yükleme Miktarı (TL)</span>
              <input
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Lütfen miktar girin"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Gönderen IBAN</span>
              <input
                type="text"
                value={senderIban}
                onChange={(e) => setSenderIban(e.target.value.toUpperCase())}
                placeholder="Lütfen banka IBAN numaranızı girin"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 outline-none transition uppercase"
              />
            </label>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Ödeme makbuzunun fotoğrafı
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {previewUrl ? (
                <div className="relative w-32 h-32 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-2xs">
                  <img
                    src={previewUrl}
                    alt="Ödeme makbuzu"
                    className="w-full h-full object-cover"
                  />
                  {uploading && (
                    <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center text-white">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  )}
                  {!uploading && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl('');
                        setReceiptUrl('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-[#FF6000] transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-blue-500 hover:bg-blue-50/40 flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-[#FF6000] transition"
                >
                  <Camera className="w-7 h-7" />
                  <span className="text-[11px] font-semibold">Fotoğraf Yükle</span>
                </button>
              )}
            </div>
          </section>

          <p className="text-[11.5px] text-slate-500 px-1 leading-relaxed">
            Transfer işleminizi tamamladıktan sonra dekont görüntüsünü yükleyip gönderin. Onay
            süreci tamamlandığında tutar otomatik olarak bakiyenize yansıtılır.
          </p>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full h-12 rounded-full bg-[#FF6000] text-white font-semibold text-sm hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition disabled:opacity-60"
          >
            {submitting ? 'Gönderiliyor...' : 'Yükleme Talebi Gönder'}
          </button>
        </form>
      </main>
    </AppShell>
  );
};
