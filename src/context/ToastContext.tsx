import React, { createContext, useCallback, useContext, useState } from 'react';
import { Check, AlertCircle, Info } from 'lucide-react';

type ToastVariant = 'default' | 'success' | 'error' | 'center-success';

interface ToastState {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, variant: ToastVariant = 'default') => {
    const id = Date.now();
    setToast({ id, message, variant });
    window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 2400);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && toast.variant === 'center-success' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none px-6">
          <div className="bg-black/80 backdrop-blur-sm text-white rounded-2xl px-6 py-4 shadow-2xl flex items-center gap-2.5 text-sm font-medium">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#10B981] text-white shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
      {toast && toast.variant !== 'center-success' && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-[440px] px-4 pointer-events-none">
          <div
            className={`mx-auto w-fit max-w-full rounded-xl px-4 py-2.5 text-sm font-medium shadow-lg flex items-center gap-2 ${
              toast.variant === 'error'
                ? 'bg-red-600 text-white'
                : toast.variant === 'success'
                  ? 'bg-[#111827] text-white'
                  : 'bg-[#111827]/95 text-white'
            }`}
          >
            {toast.variant === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-white" />
            ) : toast.variant === 'success' ? (
              <Check className="w-4 h-4 shrink-0 text-[#10B981]" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-blue-400" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
