export type UserRole = 'user' | 'vip' | 'moderator' | 'admin';

export interface User {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserRole;
  balance: number;
  pending_balance: number;
  reputation_score: number;
  vip_level: number;
  invite_code: string;
  invited_by: string | null;
  bank_holder_name: string | null;
  bank_name: string | null;
  bank_iban: string | null;
  shipping_address: string | null;
  status: 'active' | 'passive';
  created_at: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  image_url: string;
  price: number;
  old_price: number | null;
  category: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  product: Product;
}

export type OrderStatus = 'pending' | 'completed' | 'repurchase' | 'cancelled';

export interface Order {
  id: string;
  order_no: string;
  user_id: string;
  product_id: string;
  quantity: number;
  original_price: number;
  discount_amount: number;
  total_price: number;
  shipping_fee: number;
  status: OrderStatus;
  created_at: string;
  username?: string;
  product: {
    id: string;
    title: string;
    image_url: string;
    price: number;
    old_price: number | null;
  } | null;
}

export type TransactionStatus = 'pending' | 'approved' | 'rejected';

export interface BankSnapshot {
  bank_holder_name?: string | null;
  bank_name?: string | null;
  bank_iban?: string | null;
}

export interface TransactionRecord {
  id: string;
  user_id: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  fee: number;
  sender_iban: string | null;
  receipt_url: string | null;
  bank_snapshot_json: BankSnapshot | null;
  status: TransactionStatus;
  created_at: string;
  username?: string;
  user_bank?: BankSnapshot | null;
}

export interface FundLog {
  id: string;
  user_id: string;
  change_amount: number;
  balance_after: number;
  description: string;
  created_at: string;
}

export interface SystemSettings {
  site_name?: string;
  site_tagline?: string;
  header_logo_url?: string;
  auth_logo_url?: string;
  favicon_url?: string;
  deposit_bank_name?: string;
  deposit_account_holder?: string;
  deposit_iban?: string;
  support_url?: string;
  about_us?: string;
  faq_json?: string;
  [key: string]: string | undefined;
}

export interface FaqItem {
  q: string;
  a: string;
}
