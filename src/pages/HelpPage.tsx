import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Info, HelpCircle } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SubPageHeader } from '../components/SubPageHeader';
import { useAuth } from '../context/AuthContext';
import { BRAND_NAME } from '../config/brand';
import type { FaqItem } from '../types';

const DEFAULT_FAQS: FaqItem[] = [
  {
    q: 'Bakiye yükleme işlemi ne kadar sürede onaylanır?',
    a: 'Yükleme talebiniz ve ödeme makbuzunuz incelendikten sonra genellikle 5-15 dakika içinde bakiyenize yansıtılır.',
  },
  {
    q: 'Minimum para çekme tutarı ve günlük limit nedir?',
    a: "Minimum para çekme tutarı 50 TL'dir. Güvenlik gereği günde en fazla 5 kez para çekebilirsiniz ve ödemeler T+1 gün içinde hesabınıza geçer.",
  },
  {
    q: 'Sipariş ödemesi nasıl yapılır?',
    a: 'Sepetinizden veya ürün detayından sipariş oluşturduktan sonra Sipariş Geçmişi ekranındaki Öde butonuna dokunarak mevcut bakiyenizle anında ödeme yapabilirsiniz.',
  },
];

export const HelpPage: React.FC = () => {
  const { settings } = useAuth();
  const [section, setSection] = useState<'menu' | 'about' | 'faq'>('menu');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const siteName = settings.site_name?.trim() || BRAND_NAME;
  const aboutText =
    settings.about_us ||
    `${siteName}, mobil öncelikli alışveriş deneyimini şeffaf cüzdan ve sipariş yönetimiyle birleştiren modern bir e-ticaret platformudur.`;

  const faqs = useMemo<FaqItem[]>(() => {
    if (!settings.faq_json) return DEFAULT_FAQS;
    try {
      const parsed = JSON.parse(settings.faq_json) as FaqItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // fallback to plain text or default
      return [{ q: 'Sıkça Sorulan Sorular', a: settings.faq_json }];
    }
    return DEFAULT_FAQS;
  }, [settings.faq_json]);

  return (
    <AppShell narrow>
      <SubPageHeader
        title={
          section === 'about'
            ? 'Hakkımızda'
            : section === 'faq'
              ? 'SSS'
              : 'Yardım Merkezi'
        }
        backTo={section === 'menu' ? '/profile' : undefined}
        rightSlot={
          section !== 'menu' ? (
            <button
              type="button"
              onClick={() => setSection('menu')}
              className="text-xs font-medium text-[#2563EB]"
            >
              Liste
            </button>
          ) : undefined
        }
      />

      <main className="p-3.5 md:px-0 space-y-3">
        {section === 'menu' && (
          <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden divide-y divide-slate-100">
            <button
              type="button"
              onClick={() => setSection('about')}
              className="w-full px-4 py-4 flex items-center justify-between hover:bg-gray-50 transition text-left"
            >
              <div className="flex items-center gap-3">
                <Info className="w-5 h-5 text-[#111827]" />
                <span className="text-sm font-medium text-[#111827]">Hakkımızda</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>

            <button
              type="button"
              onClick={() => setSection('faq')}
              className="w-full px-4 py-4 flex items-center justify-between hover:bg-gray-50 transition text-left"
            >
              <div className="flex items-center gap-3">
                <HelpCircle className="w-5 h-5 text-[#111827]" />
                <span className="text-sm font-medium text-[#111827]">SSS</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </button>
          </section>
        )}

        {section === 'about' && (
          <section className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
            <h2 className="text-base font-bold text-slate-900">{siteName} Hakkında</h2>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
              {aboutText}
            </p>
            <button
              type="button"
              onClick={() => setSection('menu')}
              className="text-xs font-semibold text-[#2563EB] pt-2"
            >
              ← Yardım Merkezine Dön
            </button>
          </section>
        )}

        {section === 'faq' && (
          <section className="space-y-2.5">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left"
                  >
                    <span className="text-sm font-semibold text-[#111827]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-0 text-xs text-gray-600 leading-relaxed border-t border-gray-50">
                      <p className="pt-2.5">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}
      </main>
    </AppShell>
  );
};
