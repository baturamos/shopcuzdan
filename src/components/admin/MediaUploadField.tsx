import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Loader2, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

interface MediaUploadFieldProps {
  label: string;
  helperText?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: 'logos' | 'products';
  accept?: string;
  previewAspect?: 'square' | 'wide' | 'favicon';
  placeholder?: string;
}

export const MediaUploadField: React.FC<MediaUploadFieldProps> = ({
  label,
  helperText,
  value,
  onChange,
  folder,
  accept = 'image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon',
  previewAspect = 'square',
  placeholder = 'https://...',
}) => {
  const { showToast } = useToast();
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [uploading, setUploading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelected = (file: File) => {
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
      setUploading(true);
      try {
        const res = await apiRequest<{ url: string }>('/api/admin/upload', {
          method: 'POST',
          admin: true,
          body: JSON.stringify({
            dataUrl,
            folder,
            fileName: file.name,
          }),
        });
        setImgError(false);
        onChange(res.url);
        showToast('Görsel Supabase Storage\'a yüklendi.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Görsel yüklenemedi.', 'error');
      } finally {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const previewBoxClass =
    previewAspect === 'favicon'
      ? 'w-14 h-14'
      : previewAspect === 'wide'
        ? 'w-28 h-16'
        : 'w-20 h-20';

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-semibold text-slate-800 block">{label}</span>
          {helperText && <span className="text-[11px] text-slate-500">{helperText}</span>}
        </div>
        <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1 transition ${
              mode === 'upload'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3 h-3" />
            Dosya Yükle
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1 transition ${
              mode === 'url'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Link2 className="w-3 h-3" />
            Görsel URL
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3.5">
        {/* Canlı Önizleme Kutusu */}
        <div
          className={`${previewBoxClass} rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 relative`}
        >
          {uploading ? (
            <Loader2 className="w-5 h-5 animate-spin text-slate-700" />
          ) : value && !imgError ? (
            <img
              src={value}
              alt={label}
              onError={() => setImgError(true)}
              className={`w-full h-full ${previewAspect === 'square' ? 'object-cover' : 'object-contain p-1.5'}`}
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-300" />
          )}
        </div>

        {/* Giriş / Yükleme Alanı */}
        <div className="flex-1 min-w-0 space-y-2">
          {mode === 'upload' ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                type="file"
                accept={accept}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelected(file);
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="h-9 px-3.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-400 transition inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Yükleniyor...
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    Dosya Seç (Storage)
                  </>
                )}
              </button>

              {value && (
                <button
                  type="button"
                  onClick={() => {
                    setImgError(false);
                    onChange('');
                  }}
                  className="h-9 px-2.5 rounded-xl border border-red-200 bg-red-50/70 text-red-600 text-xs font-medium hover:bg-red-100/70 transition inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Temizle
                </button>
              )}
              {value && (
                <p className="w-full text-[11px] font-mono text-slate-500 truncate">{value}</p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={value}
                onChange={(e) => {
                  setImgError(false);
                  onChange(e.target.value);
                }}
                placeholder={placeholder}
                className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 outline-none transition"
              />
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    setImgError(false);
                    onChange('');
                  }}
                  title="Temizle"
                  className="h-9 w-9 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200 flex items-center justify-center shrink-0 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
