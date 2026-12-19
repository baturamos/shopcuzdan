import type { OrderStatus, TransactionStatus } from '../types';

/**
 * Örnek çıktı: 19.500,00TL / 0,00TL / 8.900,00TL
 */
export function formatTL(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${formatted}TL`;
}

/**
 * Örnek çıktı: 2026-12-19 19:45:12 (YYYY-AA-GG SS:DD:SS)
 */
export function formatDateTime(iso: string | Date | null | undefined): string {
  if (!iso) return '-';
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function getOrderStatusLabel(status: OrderStatus | string): string {
  switch (status) {
    case 'pending':
      return 'Beklemede';
    case 'completed':
      return 'Tamamlandı';
    case 'repurchase':
      return 'Yeniden Satın Al';
    case 'cancelled':
      return 'İptal';
    default:
      return status;
  }
}

export function getTransactionStatusLabel(status: TransactionStatus | string): string {
  switch (status) {
    case 'pending':
      return 'Beklemede';
    case 'approved':
      return 'Onaylandı';
    case 'rejected':
      return 'Reddedildi';
    default:
      return status;
  }
}

export function formatFundChange(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe > 0 ? '+' : '';
  return `${sign}${safe.toFixed(2)}`;
}
