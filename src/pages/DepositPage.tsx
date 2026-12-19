import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Loader2, X, Copy, Check, Building2, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';
import { formatTL } from '../utils/format';

const QUICK_AMOUNTS = [500, 1000, 2500, 5000];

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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const bankName = settings.deposit_bank_name || 'Ziraat Bankası';
  const bankIban = settings.deposit_iban || 'TR45 0001 0012 3456 7890 1234 56';
  const accountHolder = settings.deposit_account_holder || 'ShopCüzdan Ticaret A.Ş.';

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      showToast(`${label} kopyalandı`, 'success');
      setTimeout(() => setCopiedKey(null), 1600);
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
        title="Bakiye Yükle"
        backTo="/profile"
        rightSlot={
          <button
            type="button"
            onClick={() => navigate('/deposit-records')}
            className="text-xs font-bold text-neutral-700 hover:text-[#FF6000] transition"
          >
            Kayıtlar
          </button>
        }
      />

      <main className="p-3.5 md:px-0 space-y-4 pb-8">
        <section className="relative overflow-hidden rounded-[26px] p-6 bg-[#0E0F13] text-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.55)] border border-white/10">
          <div className="pointer-events-none absolute -top-20 -right-16 w-52 h-52 rounded-full bg-[#FF6000]/25 blur-[80px]" />
          <div className="relative z-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-400 font-semibold">
                Mevcut Bakiye
              </p>
              <p className="text-3xl sm:text-[34px] font-black tracking-tight mt-2 leading-none tabular-nums">
                {formatTL(user?.balance ?? 0)}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              7/24 FAST
            </span>
          </div>
        </section>

        <section className="bg-white rounded-[24px] p-5 border border-neutral-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.06)] space-y-3">
          <div className="flex items-center gap-2 pb-1">
            <span className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-700 flex items-center justify-center">
              <Building2 className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-neutral-500">
              Havale / EFT Hesap Bilgileri
            </h2>
          </div>

          <div className="divide-y divide-neutral-100">
            {bankRows.map((row) => {
              const isCopied = copiedKey === row.label;
              return (
                <div
                  key={row.label}
                  className="py-3 first:pt-1 last:pb-0.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-neutral-400">{row.label}</p>
                    <p
                      className={`text-[13.5px] font-semibold text-neutral-950 break-all mt-0.5 ${
                        row.mono ? 'font-mono text-[12.5px] tracking-tight' : ''
                      }`}
                    >
                      {row.value}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(row.label, row.value)}
                    className={`shrink-0 px-3 h-8 rounded-lg text-xs font-bold active:scale-95 transition inline-flex items-center gap-1.5 ${
                      isCopied
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-neutral-100 text-neutral-800 hover:bg-[#FF6000] hover:text-white border border-transparent'
                    }`}
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="bg-white rounded-[24px] p-5 border border-neutral-200/80 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.06)] space-y-4">
            <h2 className="text-sm font-bold text-neutral-950">Ödeme Bildirimi &amp; Dekont</h2>

            <div className="space-y-2">
              <label className="block">
                <span className="text-xs font-semibold text-neutral-700">Yükleme Miktarı (TL)</span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0,00 TL"
                  className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-neutral-200 bg-neutral-50/60 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/15 text-sm font-semibold text-neutral-950 placeholder:text-neutral-400 outline-none transition tabular-nums"
                />
              </label>
              <div className="grid grid-cols-4 gap-2">
                {QUICK_AMOUNTS.map((val) => {
                  const active = Number(amount) === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(String(val))}
                      className={`h-8 rounded-lg text-xs font-bold tabular-nums transition border ${
                        active
                          ? 'bg-neutral-950 text-white border-neutral-950'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200/80 hover:border-neutral-400'
                      }`}
                    >
                      +{val.toLocaleString('tr-TR')} TL
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-neutral-700">Gönderen IBAN</span>
              <input
                type="text"
                value={senderIban}
                onChange={(e) => setSenderIban(e.target.value.toUpperCase())}
                placeholder="TR00 0000 0000 0000 0000 0000 00"
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-neutral-200 bg-neutral-50/60 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/15 text-sm font-mono text-neutral-950 placeholder:font-sans placeholder:text-neutral-400 outline-none transition uppercase"
              />
            </label>

            <div>
              <span className="block text-xs font-semibold text-neutral-700 mb-2">
                Ödeme Dekontu Fotoğrafı
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {previewUrl ? (
                <div className="relative w-32 h-32 rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-50 shadow-2xs">
                  <img
                    src={previewUrl}
                    alt="Ödeme makbuzu"
                    className="w-full h-full object-cover"
                  />
                  {uploading && (
                    <div className="absolute inset-0 bg-neutral-950/60 backdrop-blur-xs flex items-center justify-center text-white">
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
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-neutral-950/80 text-white flex items-center justify-center hover:bg-[#FF6000] transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-28 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/70 hover:border-[#FF6000] hover:bg-orange-50/30 flex flex-col items-center justify-center gap-1.5 text-neutral-500 hover:text-[#FF6000] transition"
                >
                  <Camera className="w-6 h-6" />
                  <span className="text-xs font-bold">Dekont Görseli Yükle</span>
                  <span className="text-[11px] text-neutral-400">JPG, PNG veya WEBP (Maks. 4 MB)</span>
                </button>
              )}
            </div>
          </section>

          <p className="text-[11.5px] text-neutral-500 px-1 leading-relaxed">
            Transfer işleminizi tamamladıktan sonra dekont görüntüsünü yükleyip gönderin. Onay
            süreci tamamlandığında tutar otomatik olarak bakiyenize yansıtılır.
          </p>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="btn-luxury w-full h-12 rounded-2xl bg-[#FF6000] text-white font-bold text-sm hover:bg-[#E55600] shadow-[0_10px_24px_-8px_rgba(255,96,0,0.6)] flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <span>{submitting ? 'Gönderiliyor...' : 'Yükleme Talebi Gönder'}</span>
            {!submitting && <ArrowUpRight className="w-4 h-4" />}
          </button>
        </form>
      </main>
    </AppShell>
  );
};
