import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Loader2, X } from 'lucide-react';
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
    { label: 'İsim', value: accountHolder },
  ];

  return (
    <AppShell>
      <SubPageHeader
        title="Yükleme"
        backTo="/profile"
        rightSlot={
          <button
            type="button"
            onClick={() => navigate('/deposit-records')}
            className="text-xs font-medium text-[#2563EB] hover:underline"
          >
            Kayıtlar
          </button>
        }
      />

      <main className="p-3.5 space-y-3.5">
        {/* Koyu Degrade Bakiye Kartı */}
        <section className="rounded-2xl p-5 bg-gradient-to-br from-[#111827] via-[#1F2937] to-[#0B0F19] text-white shadow-md">
          <p className="text-xs text-gray-300 font-medium">Bakiye</p>
          <p className="text-[28px] font-extrabold tracking-tight mt-1">
            {formatTL(user?.balance ?? 0)}
          </p>
        </section>

        {/* Beyaz Banka Bilgi Kartı */}
        <section className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] divide-y divide-gray-100">
          {bankRows.map((row) => (
            <div
              key={row.label}
              className="py-3 first:pt-0.5 last:pb-0.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400">{row.label}</p>
                <p
                  className={`text-[13.5px] font-semibold text-[#111827] break-all mt-0.5 ${
                    row.mono ? 'font-mono text-[12.5px]' : ''
                  }`}
                >
                  {row.value}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(row.label, row.value)}
                className="shrink-0 px-3 h-7 rounded-md border border-[#2563EB] text-[#2563EB] text-xs font-medium hover:bg-blue-50 active:scale-95 transition"
              >
                Kopyala
              </button>
            </div>
          ))}
        </section>

        {/* Fiş Kartı */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="bg-white rounded-2xl p-4 border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] space-y-4">
            <h2 className="text-sm font-bold text-[#111827]">Fiş</h2>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Miktar</span>
              <input
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Lütfen miktar girin"
                className="mt-1.5 w-full pb-2 text-sm text-[#111827] placeholder:text-gray-400 border-b border-gray-200 focus:border-[#2563EB] outline-none bg-transparent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Gönderen IBAN</span>
              <input
                type="text"
                value={senderIban}
                onChange={(e) => setSenderIban(e.target.value.toUpperCase())}
                placeholder="Lütfen banka IBAN numaranızı girin"
                className="mt-1.5 w-full pb-2 text-sm font-mono text-[#111827] placeholder:font-sans placeholder:text-gray-400 border-b border-gray-200 focus:border-[#2563EB] outline-none bg-transparent uppercase"
              />
            </label>

            <div>
              <span className="block text-xs font-medium text-gray-600 mb-2">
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
                <div className="relative w-28 h-28 rounded-2xl overflow-hidden border border-gray-200 bg-gray-50">
                  <img
                    src={previewUrl}
                    alt="Ödeme makbuzu"
                    className="w-full h-full object-cover"
                  />
                  {uploading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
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
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-28 h-28 rounded-2xl border-2 border-dashed border-gray-300 bg-[#F5F6F8] hover:border-[#2563EB] hover:bg-blue-50/30 flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:text-[#2563EB] transition"
                >
                  <Camera className="w-7 h-7" />
                  <span className="text-[11px] font-medium">Fotoğraf Yükle</span>
                </button>
              )}
            </div>
          </section>

          <p className="text-[11.5px] text-gray-500 px-1 leading-relaxed">
            Transfer işleminizi tamamladıktan sonra dekont görüntüsünü yükleyip gönderin. Onay
            süreci tamamlandığında tutar otomatik olarak bakiyenize yansıtılır.
          </p>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full h-12 rounded-full bg-[#2563EB] text-white font-semibold text-sm hover:bg-blue-700 active:scale-[0.99] transition disabled:opacity-60"
          >
            {submitting ? 'Gönderiliyor...' : 'Gönder'}
          </button>
        </form>
      </main>
    </AppShell>
  );
};
