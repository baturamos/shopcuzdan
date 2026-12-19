import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Wallet,
  Settings,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Search,
  RefreshCw,
  Eye,
  Shield,
  Loader2,
  ArrowUpRight,
  Copy,
  History,
  SlidersHorizontal,
  Sparkles,
  Image as ImageIcon,
  TrendingUp,
} from 'lucide-react';
import { BRAND_NAME, BRAND_TAGLINE } from '../config/brand';
import type {
  FundLog,
  Order,
  Product,
  SystemSettings,
  TransactionRecord,
  User,
  UserRole,
} from '../types';
import { apiRequest, getAdminPassword, setAdminPassword } from '../utils/api';
import {
  formatDateTime,
  formatFundChange,
  formatTL,
  getOrderStatusLabel,
  getTransactionStatusLabel,
} from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandLogo } from '../components/BrandLogo';
import { MediaUploadField } from '../components/admin/MediaUploadField';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'users' | 'finance' | 'settings';
type UserModalTab = 'profile' | 'balance' | 'logs';

interface DashboardStats {
  totalUsers: number;
  totalOrders: number;
  totalProducts: number;
  activeProducts: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  dailyVolume: number;
}

interface ProductFormState {
  id?: string;
  title: string;
  description: string;
  image_url: string;
  price: string;
  old_price: string;
  category: string;
  sort_order: string;
  is_active: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  title: '',
  description: '',
  image_url: '',
  price: '',
  old_price: '',
  category: 'Genel',
  sort_order: '0',
  is_active: true,
};

const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Standart Üye',
  vip: 'VIP Üye',
  moderator: 'Moderatör',
  admin: 'Yönetici',
};

const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  user: 'bg-slate-100 text-slate-700',
  vip: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
  moderator: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70',
  admin: 'bg-[#FF6000] text-white',
};

export const AdminPage: React.FC = () => {
  const { showToast } = useToast();
  const { settings: liveSettings, refreshSettings } = useAuth();

  const [authed, setAuthed] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [loadingData, setLoadingData] = useState(false);

  // Data states
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalOrders: 0,
    totalProducts: 0,
    activeProducts: 0,
    pendingDeposits: 0,
    pendingWithdrawals: 0,
    dailyVolume: 0,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState<'all' | 'active' | 'passive'>('all');

  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [financeSubTab, setFinanceSubTab] = useState<'deposit' | 'withdraw'>('deposit');

  const [settingsForm, setSettingsForm] = useState<SystemSettings>({
    site_name: BRAND_NAME,
    site_tagline: BRAND_TAGLINE,
    header_logo_url: '',
    auth_logo_url: '',
    favicon_url: '',
    deposit_bank_name: '',
    deposit_account_holder: '',
    deposit_iban: '',
    support_url: '',
    about_us: '',
    faq_json: '',
  });

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);

  // User modal (Profile + Balance + Fund Logs)
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userModalTab, setUserModalTab] = useState<UserModalTab>('profile');
  const [userForm, setUserForm] = useState({
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    role: 'user' as UserRole,
    vip_level: '0',
    reputation_score: '100',
    status: 'active' as 'active' | 'passive',
    bank_holder_name: '',
    bank_name: '',
    bank_iban: '',
    shipping_address: '',
  });
  const [balanceMode, setBalanceMode] = useState<'adjust' | 'set'>('adjust');
  const [balanceValue, setBalanceValue] = useState('');
  const [balanceNote, setBalanceNote] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [savingBalance, setSavingBalance] = useState(false);
  const [userLogs, setUserLogs] = useState<FundLog[]>([]);
  const [loadingUserLogs, setLoadingUserLogs] = useState(false);

  const [previewReceipt, setPreviewReceipt] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const siteDisplayName = liveSettings.site_name?.trim() || BRAND_NAME;

  // Initial verify if sessionStorage has admin password
  useEffect(() => {
    const existing = getAdminPassword();
    if (!existing) {
      setCheckingAuth(false);
      return;
    }
    (async () => {
      try {
        await apiRequest('/api/admin-check', {
          method: 'POST',
          auth: false,
          body: JSON.stringify({ password: existing }),
        });
        setAuthed(true);
      } catch {
        setAdminPassword(null);
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, []);

  const loadTabData = useCallback(
    async (tab: AdminTab, searchQuery = '') => {
      setLoadingData(true);
      try {
        if (tab === 'dashboard') {
          const res = await apiRequest<DashboardStats>('/api/admin/dashboard', { admin: true });
          setStats(res);
        } else if (tab === 'products') {
          const res = await apiRequest<{ products: Product[] }>('/api/admin/products', {
            admin: true,
          });
          setProducts(res.products ?? []);
        } else if (tab === 'orders') {
          const res = await apiRequest<{ orders: Order[] }>('/api/admin/orders', { admin: true });
          setOrders(res.orders ?? []);
        } else if (tab === 'users') {
          const q = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : '';
          const res = await apiRequest<{ users: User[] }>(`/api/admin/users${q}`, { admin: true });
          setUsers(res.users ?? []);
        } else if (tab === 'finance') {
          const res = await apiRequest<{ transactions: TransactionRecord[] }>(
            '/api/admin/transactions',
            { admin: true }
          );
          setTransactions(res.transactions ?? []);
        } else if (tab === 'settings') {
          const res = await apiRequest<{ settings: SystemSettings }>('/api/admin/settings', {
            admin: true,
          });
          setSettingsForm({
            site_name: res.settings?.site_name ?? BRAND_NAME,
            site_tagline: res.settings?.site_tagline ?? BRAND_TAGLINE,
            header_logo_url: res.settings?.header_logo_url ?? '',
            auth_logo_url: res.settings?.auth_logo_url ?? '',
            favicon_url: res.settings?.favicon_url ?? '',
            deposit_bank_name: res.settings?.deposit_bank_name ?? '',
            deposit_account_holder: res.settings?.deposit_account_holder ?? '',
            deposit_iban: res.settings?.deposit_iban ?? '',
            support_url: res.settings?.support_url ?? '',
            about_us: res.settings?.about_us ?? '',
            faq_json: res.settings?.faq_json ?? '',
          });
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Veriler alınamadı.', 'error');
      } finally {
        setLoadingData(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (authed) {
      void loadTabData(activeTab, activeTab === 'users' ? userSearch : '');
    }
  }, [authed, activeTab, loadTabData, userSearch]);

  const loadSelectedUserLogs = useCallback(
    async (userId: string) => {
      setLoadingUserLogs(true);
      try {
        const res = await apiRequest<{ logs: FundLog[] }>(
          `/api/admin/user-logs?userId=${encodeURIComponent(userId)}`,
          { admin: true }
        );
        setUserLogs(res.logs ?? []);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'İşlem geçmişi alınamadı.', 'error');
      } finally {
        setLoadingUserLogs(false);
      }
    },
    [showToast]
  );

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput) {
      showToast('Lütfen yönetici şifresini girin.', 'error');
      return;
    }
    setLoggingIn(true);
    try {
      await apiRequest('/api/admin-check', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ password: passwordInput }),
      });
      setAdminPassword(passwordInput);
      setPasswordInput('');
      setAuthed(true);
      showToast('Yönetici girişi başarılı', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Giriş başarısız.', 'error');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleAdminLogout = () => {
    setAdminPassword(null);
    setAuthed(false);
    showToast('Yönetici oturumu kapatıldı', 'default');
  };

  // Product actions
  const existingCategories = useMemo(() => {
    const set = new Set<string>(['Genel', 'Akıllı Saat', 'Ses & Kulaklık', 'Kamera', 'Fırsatlar', 'Grup Alımı', 'Ev & Yaşam']);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productStatusFilter === 'active' && !p.is_active) return false;
      if (productStatusFilter === 'passive' && p.is_active) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, productStatusFilter]);

  const openCreateProduct = () => {
    const nextSort = products.length > 0 ? Math.max(...products.map((p) => p.sort_order ?? 0)) + 1 : 1;
    setProductForm({ ...EMPTY_PRODUCT_FORM, sort_order: String(nextSort) });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setProductForm({
      id: p.id,
      title: p.title,
      description: p.description ?? '',
      image_url: p.image_url,
      price: String(p.price),
      old_price: p.old_price !== null ? String(p.old_price) : '',
      category: p.category,
      sort_order: String(p.sort_order ?? 0),
      is_active: p.is_active,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.image_url.trim()) {
      showToast('Lütfen ürün görseli yükleyin veya görsel URL\'si girin.', 'error');
      return;
    }
    setSavingProduct(true);
    try {
      const payload = {
        id: productForm.id,
        title: productForm.title,
        description: productForm.description,
        image_url: productForm.image_url,
        price: Number(productForm.price),
        old_price: productForm.old_price.trim() ? Number(productForm.old_price) : null,
        category: productForm.category,
        sort_order: Number(productForm.sort_order || 0),
        is_active: productForm.is_active,
      };
      await apiRequest('/api/admin/products', {
        method: productForm.id ? 'PATCH' : 'POST',
        admin: true,
        body: JSON.stringify(payload),
      });
      showToast(productForm.id ? 'Ürün güncellendi' : 'Yeni ürün eklendi', 'success');
      setProductModalOpen(false);
      await loadTabData('products');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ürün kaydedilemedi.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    try {
      await apiRequest('/api/admin/products', {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({ id: product.id, is_active: !product.is_active }),
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: !product.is_active } : p))
      );
      showToast(
        !product.is_active ? 'Ürün yayına alındı' : 'Ürün pasife alındı',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Durum güncellenemedi.', 'error');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Bu ürünü kalıcı olarak silmek istediğinizden emin misiniz?')) return;
    try {
      await apiRequest(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        admin: true,
      });
      showToast('Ürün silindi', 'success');
      await loadTabData('products');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ürün silinemedi.', 'error');
    }
  };

  // Order status update
  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    try {
      await apiRequest('/api/admin/orders', {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({ id: orderId, status }),
      });
      showToast('Sipariş durumu güncellendi', 'success');
      await loadTabData('orders');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Durum güncellenemedi.', 'error');
    }
  };

  // User edit & balance management
  const filteredUsers = useMemo(() => {
    if (userRoleFilter === 'all') return users;
    if (userRoleFilter === 'passive') return users.filter((u) => u.status === 'passive');
    return users.filter((u) => u.role === userRoleFilter);
  }, [users, userRoleFilter]);

  const openEditUser = (u: User, initialTab: UserModalTab = 'profile') => {
    setEditingUser(u);
    setUserModalTab(initialTab);
    setUserForm({
      username: u.username,
      first_name: u.first_name ?? '',
      last_name: u.last_name ?? '',
      email: u.email ?? '',
      phone: u.phone ?? '',
      role: u.role ?? 'user',
      vip_level: String(u.vip_level),
      reputation_score: String(u.reputation_score),
      status: u.status,
      bank_holder_name: u.bank_holder_name ?? '',
      bank_name: u.bank_name ?? '',
      bank_iban: u.bank_iban ?? '',
      shipping_address: u.shipping_address ?? '',
    });
    setBalanceMode('adjust');
    setBalanceValue('');
    setBalanceNote('');
    void loadSelectedUserLogs(u.id);
  };

  const handleSaveUserProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/admin/users', {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({
          id: editingUser.id,
          username: userForm.username,
          first_name: userForm.first_name,
          last_name: userForm.last_name,
          email: userForm.email,
          phone: userForm.phone,
          role: userForm.role,
          vip_level: Number(userForm.vip_level),
          reputation_score: Number(userForm.reputation_score),
          status: userForm.status,
          bank_holder_name: userForm.bank_holder_name || null,
          bank_name: userForm.bank_name || null,
          bank_iban: userForm.bank_iban || null,
          shipping_address: userForm.shipping_address || null,
          balanceMode: 'none',
        }),
      });
      setEditingUser(res.user);
      setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      showToast('Üye bilgileri güncellendi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Üye güncellenemedi.', 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const previewBalanceCalc = useMemo(() => {
    if (!editingUser) return null;
    const current = Number(editingUser.balance ?? 0);
    const parsed = Number(balanceValue.replace(',', '.'));
    if (!balanceValue.trim() || !Number.isFinite(parsed)) {
      return { current, delta: 0, next: current, valid: false };
    }
    if (balanceMode === 'set') {
      const next = Number(parsed.toFixed(2));
      const delta = Number((next - current).toFixed(2));
      return { current, delta, next, valid: next >= 0 && delta !== 0 };
    }
    const delta = Number(parsed.toFixed(2));
    const next = Number((current + delta).toFixed(2));
    return { current, delta, next, valid: next >= 0 && delta !== 0 };
  }, [editingUser, balanceMode, balanceValue]);

  const handleSaveUserBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !previewBalanceCalc?.valid) {
      showToast('Lütfen geçerli bir bakiye tutarı girin.', 'error');
      return;
    }
    setSavingBalance(true);
    try {
      const res = await apiRequest<{ user: User; balanceDelta: number }>('/api/admin/users', {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({
          id: editingUser.id,
          balanceMode,
          balanceValue: Number(balanceValue.replace(',', '.')),
          balanceNote: balanceNote.trim(),
        }),
      });
      setEditingUser(res.user);
      setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      setBalanceValue('');
      setBalanceNote('');
      showToast(
        `Bakiye güncellendi (${formatFundChange(res.balanceDelta)} TL) ve işlem geçmişine kaydedildi.`,
        'success'
      );
      await loadSelectedUserLogs(res.user.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bakiye güncellenemedi.', 'error');
    } finally {
      setSavingBalance(false);
    }
  };

  // Transaction approve/reject
  const handleTransactionAction = async (id: string, action: 'approve' | 'reject') => {
    try {
      await apiRequest('/api/admin/transactions', {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({ id, action }),
      });
      showToast(
        action === 'approve' ? 'İşlem onaylandı' : 'İşlem reddedildi',
        action === 'approve' ? 'success' : 'default'
      );
      await loadTabData('finance');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'İşlem sonuçlandırılamadı.', 'error');
    }
  };

  // Settings save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        admin: true,
        body: JSON.stringify({ settings: settingsForm }),
      });
      await refreshSettings();
      showToast('Logo ve site ayarları kaydedildi; tüm sitede güncellendi.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ayarlar kaydedilemedi.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      showToast('Üye ID kopyalandı', 'default');
    } catch {
      // ignore
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-slate-900" />
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-[#F5F7FA] to-slate-200/70 flex items-center justify-center p-4">
        <form
          onSubmit={handleAdminLogin}
          className="w-full max-w-sm bg-white rounded-3xl p-7 shadow-[0_20px_50px_rgba(15,23,42,0.08)] border border-slate-200/80 space-y-5"
        >
          <div className="flex flex-col items-center text-center">
            <BrandLogo size="lg" variant="auth" className="mb-3.5" />
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {siteDisplayName} Yönetim Paneli
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Güvenli erişim için yönetici şifresini doğrulayın
            </p>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Yönetici Şifresi</span>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="••••••••••••"
              autoFocus
              className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 outline-none text-sm transition"
            />
          </label>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full h-11 rounded-xl bg-[#FF6000] text-white font-semibold text-sm hover:bg-[#E55600] active:scale-[0.99] transition shadow-sm disabled:opacity-60"
          >
            {loggingIn ? 'Doğrulanıyor...' : 'Panele Giriş Yap'}
          </button>

          <div className="text-center pt-1">
            <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-800 transition">
              ← Mağazaya Dön
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const navItems: Array<{
    key: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { key: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard },
    { key: 'settings', label: 'Logo & Site Ayarları', icon: Settings },
    { key: 'products', label: 'Ürün Yönetimi', icon: Package },
    { key: 'users', label: 'Üyeler & Bakiye', icon: Users },
    { key: 'orders', label: 'Siparişler', icon: ShoppingBag },
    {
      key: 'finance',
      label: 'Finansal Onaylar',
      icon: Wallet,
      badge: stats.pendingDeposits + stats.pendingWithdrawals,
    },
  ];

  const filteredTransactions = transactions.filter((t) => t.type === financeSubTab);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900">
      {/* Üst Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" variant="header" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-slate-900 tracking-tight">
                {siteDisplayName}
              </h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FF6000] text-white">
                Admin
              </span>
            </div>
            <p className="text-[11px] text-slate-500">İçerik, Ürün, Üye &amp; Finans Merkezi</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadTabData(activeTab, activeTab === 'users' ? userSearch : '')}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Yenile</span>
          </button>
          <Link
            to="/"
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 flex items-center gap-1 transition"
          >
            <span>Mağaza</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </Link>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="h-9 px-3 rounded-xl bg-red-50 text-red-600 border border-red-100 text-xs font-semibold hover:bg-red-100/80 flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Çıkış</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
        {/* Sol Menü */}
        <aside className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:sticky lg:top-22 lg:self-start">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`shrink-0 flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#FF6000] text-white shadow-[0_6px_16px_rgba(15,23,42,0.16)]'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Ana İçerik */}
        <main className="min-w-0 space-y-5">
          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">Genel Bakış</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Platform performansı, bekleyen finansal talepler ve hızlı yönetim kısayolları
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[
                  {
                    label: 'Toplam Üye',
                    value: String(stats.totalUsers),
                    sub: 'Kayıtlı kullanıcı hesabı',
                    accent: 'text-slate-900',
                    icon: Users,
                    iconBg: 'bg-slate-100 text-slate-700',
                  },
                  {
                    label: 'Aktif / Toplam Ürün',
                    value: `${stats.activeProducts} / ${stats.totalProducts}`,
                    sub: 'Mağazada listelenen katalog',
                    accent: 'text-slate-900',
                    icon: Package,
                    iconBg: 'bg-indigo-50 text-indigo-600',
                  },
                  {
                    label: 'Günlük İşlem Hacmi',
                    value: formatTL(stats.dailyVolume),
                    sub: 'Onaylı yükleme + sipariş',
                    accent: 'text-emerald-600',
                    icon: TrendingUp,
                    iconBg: 'bg-emerald-50 text-emerald-600',
                  },
                  {
                    label: 'Bekleyen Yükleme',
                    value: String(stats.pendingDeposits),
                    sub: 'Onay bekleyen dekont',
                    accent: 'text-[#FF6000]',
                    icon: Wallet,
                    iconBg: 'bg-blue-50 text-[#FF6000]',
                  },
                  {
                    label: 'Bekleyen Çekim',
                    value: String(stats.pendingWithdrawals),
                    sub: 'İnceleme bekleyen çekim',
                    accent: 'text-amber-600',
                    icon: Shield,
                    iconBg: 'bg-amber-50 text-amber-600',
                  },
                  {
                    label: 'Toplam Sipariş',
                    value: String(stats.totalOrders),
                    sub: 'Tüm sipariş kayıtları',
                    accent: 'text-slate-900',
                    icon: ShoppingBag,
                    iconBg: 'bg-slate-100 text-slate-700',
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                          <p className={`text-2xl font-extrabold mt-2 tabular-nums ${card.accent}`}>
                            {card.value}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">{card.sub}</p>
                        </div>
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Hızlı Erişim Kartları */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 hover:shadow-sm transition text-left flex items-center gap-3.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#FF6000] text-white flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">Logo &amp; Marka Ayarları</p>
                    <p className="text-xs text-slate-500">Header, giriş logosu &amp; favicon</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 hover:shadow-sm transition text-left flex items-center gap-3.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#FF6000] text-white flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">Ürün Kataloğunu Yönet</p>
                    <p className="text-xs text-slate-500">Görsel yükle, sırala, düzenle</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 hover:shadow-sm transition text-left flex items-center gap-3.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">Üyeler &amp; Bakiye Yönetimi</p>
                    <p className="text-xs text-slate-500">Profil, rol ve manuel bakiye</p>
                  </div>
                </button>
              </div>
            </section>
          )}

          {/* 2. LOGO & SİTE AYARLARI */}
          {activeTab === 'settings' && (
            <section className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Logo &amp; Site Ayarları
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Logoları dosya yükleyerek (Supabase Storage) veya görsel URL&apos;si girerek
                  güncelleyin; değişiklikler tüm sitede anında geçerli olur.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5 max-w-4xl">
                {/* Marka & Logo Kartı */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-xl bg-[#FF6000] text-white flex items-center justify-center">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Logo &amp; Marka Kimliği
                        </h3>
                        <p className="text-xs text-slate-500">
                          Header, giriş/footer ekranları ve tarayıcı sekmesi ikonu
                        </p>
                      </div>
                    </div>

                    {/* Canlı Mini Önizleme */}
                    <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80">
                      <BrandLogo
                        size="sm"
                        variant="header"
                        srcOverride={settingsForm.header_logo_url ?? ''}
                      />
                      <div className="leading-tight">
                        <p className="text-xs font-bold text-slate-900">
                          {settingsForm.site_name?.trim() || BRAND_NAME}
                        </p>
                        <p className="text-[10px] text-slate-500">Canlı Header Önizleme</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Site / Marka Adı</span>
                      <input
                        type="text"
                        value={settingsForm.site_name ?? ''}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, site_name: e.target.value }))
                        }
                        placeholder={BRAND_NAME}
                        className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Site Sloganı</span>
                      <input
                        type="text"
                        value={settingsForm.site_tagline ?? ''}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, site_tagline: e.target.value }))
                        }
                        placeholder={BRAND_TAGLINE}
                        className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <MediaUploadField
                      label="Header Logosu"
                      helperText="Üst menüde ve yönetici başlığında görüntülenir (PNG, SVG, WEBP önerilir)."
                      value={settingsForm.header_logo_url ?? ''}
                      onChange={(url) =>
                        setSettingsForm((s) => ({ ...s, header_logo_url: url }))
                      }
                      folder="logos"
                      previewAspect="wide"
                    />

                    <MediaUploadField
                      label="Footer / Giriş & Profil Logosu"
                      helperText="Giriş, kayıt, profil ve alt bilgi alanlarında kullanılır."
                      value={settingsForm.auth_logo_url ?? ''}
                      onChange={(url) =>
                        setSettingsForm((s) => ({ ...s, auth_logo_url: url }))
                      }
                      folder="logos"
                      previewAspect="wide"
                    />

                    <MediaUploadField
                      label="Favicon (Tarayıcı Sekme İkonu)"
                      helperText="Kare PNG, ICO veya SVG görseli yükleyebilir veya URL girebilirsiniz."
                      value={settingsForm.favicon_url ?? ''}
                      onChange={(url) =>
                        setSettingsForm((s) => ({ ...s, favicon_url: url }))
                      }
                      folder="logos"
                      previewAspect="favicon"
                    />
                  </div>
                </div>

                {/* Finansal & Genel Ayarlar Kartı */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
                  <div className="pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">
                      Banka, Destek ve İçerik Ayarları
                    </h3>
                    <p className="text-xs text-slate-500">
                      Yatırım IBAN bilgileri, müşteri hizmetleri ve yardım merkezi metinleri
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Yatırım Banka Adı</span>
                      <input
                        type="text"
                        value={settingsForm.deposit_bank_name ?? ''}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, deposit_bank_name: e.target.value }))
                        }
                        className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Alıcı İsmi</span>
                      <input
                        type="text"
                        value={settingsForm.deposit_account_holder ?? ''}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            deposit_account_holder: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">
                        Yatırım IBAN Numarası
                      </span>
                      <input
                        type="text"
                        value={settingsForm.deposit_iban ?? ''}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, deposit_iban: e.target.value }))
                        }
                        className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm font-mono outline-none transition"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">
                        Müşteri Hizmetleri Linki
                      </span>
                      <input
                        type="text"
                        value={settingsForm.support_url ?? ''}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, support_url: e.target.value }))
                        }
                        placeholder="https://wa.me/905550000000"
                        className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">Hakkımızda Metni</span>
                    <textarea
                      rows={3}
                      value={settingsForm.about_us ?? ''}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, about_us: e.target.value }))
                      }
                      className="mt-1.5 w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-sm outline-none transition"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      SSS Metni (JSON dizi formatı: [{`{"q":"Soru","a":"Cevap"}`}])
                    </span>
                    <textarea
                      rows={5}
                      value={settingsForm.faq_json ?? ''}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, faq_json: e.target.value }))
                      }
                      className="mt-1.5 w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] focus:ring-2 focus:ring-[#FF6000]/20 text-xs font-mono outline-none transition"
                    />
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="h-11 px-7 rounded-xl bg-[#FF6000] text-white text-sm font-semibold hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                    {savingSettings ? 'Kaydediliyor...' : 'Tüm Site & Logo Ayarlarını Kaydet'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* 3. ÜRÜN & ÜRÜN GÖRSELİ YÖNETİMİ */}
          {activeTab === 'products' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    Ürün &amp; Görsel Yönetimi ({filteredProducts.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ürün ekleyin, görsellerini yükleyin, sıralamayı ve aktiflik durumunu yönetin
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateProduct}
                  className="h-10 px-4 rounded-xl bg-[#FF6000] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#E55600] active:scale-[0.99] shadow-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  Yeni Ürün Ekle
                </button>
              </div>

              {/* Arama & Filtre Barı */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Ürün adı, açıklama veya kategori ara..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#FF6000] outline-none transition"
                  />
                </div>
                <div className="inline-flex bg-slate-100 rounded-xl p-1 text-xs">
                  {(
                    [
                      { key: 'all', label: 'Tümü' },
                      { key: 'active', label: 'Aktif' },
                      { key: 'passive', label: 'Pasif' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setProductStatusFilter(f.key)}
                      className={`px-3 py-1 rounded-lg font-semibold transition ${
                        productStatusFilter === f.key
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 border-b border-slate-200/70 text-slate-500">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Sıra</th>
                        <th className="py-3 px-4 font-semibold">Ürün</th>
                        <th className="py-3 px-4 font-semibold">Kategori</th>
                        <th className="py-3 px-4 font-semibold">Fiyat</th>
                        <th className="py-3 px-4 font-semibold">Durum</th>
                        <th className="py-3 px-4 font-semibold text-right">İşlemler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-slate-400">
                            Kriterlere uygun ürün bulunamadı.
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4">
                              <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-lg bg-slate-100 text-slate-700 font-mono font-semibold text-[11px]">
                                #{p.sort_order ?? 0}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3 min-w-[240px]">
                                <img
                                  src={p.image_url}
                                  alt={p.title}
                                  className="w-12 h-12 rounded-xl object-cover bg-slate-100 border border-slate-200/70 shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 line-clamp-1">
                                    {p.title}
                                  </p>
                                  {p.description ? (
                                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                      {p.description}
                                    </p>
                                  ) : (
                                    <p className="text-[11px] text-slate-400 italic mt-0.5">
                                      Açıklama girilmemiş
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                                {p.category}
                              </span>
                            </td>
                            <td className="py-3 px-4 tabular-nums">
                              <p className="font-bold text-slate-900">{formatTL(p.price)}</p>
                              {p.old_price && p.old_price > p.price && (
                                <p className="text-[11px] text-slate-400 line-through">
                                  {formatTL(p.old_price)}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => void handleToggleProductActive(p)}
                                title="Aktif / Pasif Değiştir"
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold transition ${
                                  p.is_active
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    p.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                                  }`}
                                />
                                {p.is_active ? 'Aktif' : 'Pasif'}
                              </button>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditProduct(p)}
                                  className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
                                  title="Düzenle"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteProduct(p.id)}
                                  className="p-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 transition"
                                  title="Sil"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* 4. ÜYE BİLGİLERİ & BAKİYE YÖNETİMİ */}
          {activeTab === 'users' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    Üye Bilgileri &amp; Bakiye Yönetimi ({filteredUsers.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ad, e-posta, kullanıcı adı veya ID ile arayın; üye bilgilerini ve bakiyelerini
                    log kaydıyla yönetin
                  </p>
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Ad, soyad, kullanıcı adı, e-posta, telefon veya ID..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#FF6000] outline-none transition"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {[
                    { key: 'all', label: 'Tümü' },
                    { key: 'user', label: 'Standart' },
                    { key: 'vip', label: 'VIP' },
                    { key: 'moderator', label: 'Moderatör' },
                    { key: 'admin', label: 'Yönetici' },
                    { key: 'passive', label: 'Pasif' },
                  ].map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setUserRoleFilter(chip.key)}
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        userRoleFilter === chip.key
                          ? 'bg-[#FF6000] text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 border-b border-slate-200/70 text-slate-500">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Üye / ID</th>
                        <th className="py-3 px-4 font-semibold">İletişim</th>
                        <th className="py-3 px-4 font-semibold">Bakiye</th>
                        <th className="py-3 px-4 font-semibold">Rol / VIP</th>
                        <th className="py-3 px-4 font-semibold">Durum</th>
                        <th className="py-3 px-4 font-semibold text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-slate-400">
                            Aramanızla eşleşen üye bulunamadı.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => {
                          const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim();
                          const initials = (fullName || u.username).slice(0, 2).toUpperCase();
                          return (
                            <tr key={u.id} className="hover:bg-slate-50/70 transition">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3 min-w-[200px]">
                                  <div className="w-9 h-9 rounded-xl bg-[#FF6000] text-white text-xs font-bold flex items-center justify-center shrink-0">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-900 truncate">
                                      {fullName || u.username}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">
                                      @{u.username}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => void copyId(u.id)}
                                      className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 hover:text-slate-700 mt-0.5"
                                      title="ID Kopyala"
                                    >
                                      <span>{u.id.slice(0, 8)}...</span>
                                      <Copy className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <p className="text-slate-700 font-medium">
                                  {u.email || <span className="text-slate-400">-</span>}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {u.phone || <span className="text-slate-400">Telefon yok</span>}
                                </p>
                              </td>
                              <td className="py-3 px-4 tabular-nums">
                                <p className="font-extrabold text-emerald-600 text-[13px]">
                                  {formatTL(u.balance)}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  İşlemde: {formatTL(u.pending_balance)}
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                    ROLE_BADGE_CLASSES[u.role ?? 'user']
                                  }`}
                                >
                                  {ROLE_LABELS[u.role ?? 'user']}
                                </span>
                                <p className="text-[11px] text-slate-500 mt-1">
                                  VIP {u.vip_level} · {u.reputation_score} Puan
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold ${
                                    u.status === 'active'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-red-50 text-red-600'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      u.status === 'active' ? 'bg-emerald-500' : 'bg-red-500'
                                    }`}
                                  />
                                  {u.status === 'active' ? 'Aktif' : 'Pasif'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditUser(u, 'balance')}
                                    className="px-2.5 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-100 text-xs font-semibold transition"
                                  >
                                    ± Bakiye
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditUser(u, 'profile')}
                                    className="px-3 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition"
                                  >
                                    Yönet
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* 5. SİPARİŞ YÖNETİMİ */}
          {activeTab === 'orders' && (
            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Sipariş Yönetimi ({orders.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Üye siparişlerini takip edin ve sipariş durumlarını güncelleyin
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 border-b border-slate-200/70 text-slate-500">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Sipariş No / Tarih</th>
                        <th className="py-3 px-4 font-semibold">Üye</th>
                        <th className="py-3 px-4 font-semibold">Ürün</th>
                        <th className="py-3 px-4 font-semibold">Tutar</th>
                        <th className="py-3 px-4 font-semibold">Durum Güncelle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400">
                            Henüz sipariş kaydı bulunmuyor.
                          </td>
                        </tr>
                      ) : (
                        orders.map((o) => (
                          <tr key={o.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4">
                              <p className="font-mono font-semibold text-slate-900">{o.order_no}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {formatDateTime(o.created_at)}
                              </p>
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-800">{o.username}</td>
                            <td className="py-3 px-4">
                              <p className="max-w-[220px] truncate font-medium text-slate-800">
                                {o.product?.title ?? '-'}
                              </p>
                              <p className="text-[11px] text-slate-400">Adet: x{o.quantity}</p>
                            </td>
                            <td className="py-3 px-4 font-bold tabular-nums">
                              {formatTL(o.total_price)}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={o.status}
                                onChange={(e) => void handleUpdateOrderStatus(o.id, e.target.value)}
                                className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-[#FF6000] transition"
                              >
                                <option value="pending">{getOrderStatusLabel('pending')}</option>
                                <option value="completed">{getOrderStatusLabel('completed')}</option>
                                <option value="repurchase">
                                  {getOrderStatusLabel('repurchase')}
                                </option>
                                <option value="cancelled">{getOrderStatusLabel('cancelled')}</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* 6. FİNANSAL ONAYLAR */}
          {activeTab === 'finance' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    Finansal Onaylar
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Bakiye yükleme dekontlarını ve para çekme taleplerini inceleyin
                  </p>
                </div>
                <div className="inline-flex bg-white rounded-xl p-1 border border-slate-200 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setFinanceSubTab('deposit')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      financeSubTab === 'deposit'
                        ? 'bg-[#FF6000] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Yükleme Talepleri
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinanceSubTab('withdraw')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      financeSubTab === 'withdraw'
                        ? 'bg-[#FF6000] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Çekim Talepleri
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 border-b border-slate-200/70 text-slate-500">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Üye / Tarih</th>
                        <th className="py-3 px-4 font-semibold">Tutar</th>
                        <th className="py-3 px-4 font-semibold">
                          {financeSubTab === 'deposit' ? 'Gönderen IBAN & Dekont' : 'Banka Bilgisi'}
                        </th>
                        <th className="py-3 px-4 font-semibold">Durum</th>
                        <th className="py-3 px-4 font-semibold text-right">Onay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400">
                            Kayıt bulunmuyor.
                          </td>
                        </tr>
                      ) : (
                        filteredTransactions.map((tx) => {
                          const bankInfo = tx.bank_snapshot_json || tx.user_bank;
                          return (
                            <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-900">{tx.username}</p>
                                <p className="text-[11px] text-slate-400">
                                  {formatDateTime(tx.created_at)}
                                </p>
                              </td>
                              <td
                                className={`py-3 px-4 font-extrabold tabular-nums ${
                                  tx.type === 'deposit' ? 'text-emerald-600' : 'text-slate-900'
                                }`}
                              >
                                {formatTL(tx.amount)}
                              </td>
                              <td className="py-3 px-4">
                                {tx.type === 'deposit' ? (
                                  <div className="space-y-1">
                                    <p className="font-mono text-[11px] text-slate-600">
                                      {tx.sender_iban || '-'}
                                    </p>
                                    {tx.receipt_url && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewReceipt(tx.receipt_url)}
                                        className="inline-flex items-center gap-1 text-[#FF6000] font-semibold hover:underline"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        Dekontu Gör
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-0.5 text-[11.5px]">
                                    <p className="font-semibold text-slate-900">
                                      {bankInfo?.bank_name || '-'} ·{' '}
                                      {bankInfo?.bank_holder_name || '-'}
                                    </p>
                                    <p className="font-mono text-slate-500">
                                      {bankInfo?.bank_iban || '-'}
                                    </p>
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full font-semibold ${
                                    tx.status === 'approved'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : tx.status === 'rejected'
                                        ? 'bg-red-50 text-red-600'
                                        : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {getTransactionStatusLabel(tx.status)}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                {tx.status === 'pending' ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => void handleTransactionAction(tx.id, 'approve')}
                                      className="px-3 h-8 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 inline-flex items-center gap-1 transition"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      Onayla
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleTransactionAction(tx.id, 'reject')}
                                      className="px-3 h-8 rounded-xl bg-red-50 text-red-600 border border-red-100 font-semibold hover:bg-red-100 inline-flex items-center gap-1 transition"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      Reddet
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">Sonuçlandı</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* ÜRÜN EKLE / DÜZENLE MODALI */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setProductModalOpen(false)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-3xl p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto border border-slate-200/80"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {productForm.id ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}
                </h3>
                <p className="text-xs text-slate-500">
                  Ürün görselini Supabase Storage&apos;a yükleyebilir veya URL ile ekleyebilirsiniz
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <MediaUploadField
              label="Ürün Görseli"
              helperText="Kare (1:1) yüksek çözünürlüklü ürün görseli önerilir (max 4 MB)."
              value={productForm.image_url}
              onChange={(url) => setProductForm((f) => ({ ...f, image_url: url }))}
              folder="products"
              previewAspect="square"
            />

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Ürün Adı</span>
              <input
                type="text"
                required
                value={productForm.title}
                onChange={(e) => setProductForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Örn: Apple Watch Ultra 2 Titanyum Kasa"
                className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Ürün Açıklaması</span>
              <textarea
                rows={3}
                value={productForm.description}
                onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Ürünün öne çıkan özellikleri, garanti veya teslimat detayları..."
                className="mt-1.5 w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition resize-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Güncel Fiyat (TL)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))}
                  className="mt-1.5 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Eski Fiyat (TL)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={productForm.old_price}
                  onChange={(e) => setProductForm((f) => ({ ...f, old_price: e.target.value }))}
                  placeholder="Opsiyonel"
                  className="mt-1.5 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Gösterim Sırası</span>
                <input
                  type="number"
                  step="1"
                  value={productForm.sort_order}
                  onChange={(e) => setProductForm((f) => ({ ...f, sort_order: e.target.value }))}
                  className="mt-1.5 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Kategori</span>
                <input
                  type="text"
                  list="product-categories-list"
                  value={productForm.category}
                  onChange={(e) => setProductForm((f) => ({ ...f, category: e.target.value }))}
                  className="mt-1.5 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                />
                <datalist id="product-categories-list">
                  {existingCategories.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </label>

              <label className="flex items-center gap-2.5 pt-5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={productForm.is_active}
                  onChange={(e) => setProductForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="w-4 h-4 rounded accent-slate-900"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Mağazada Satışta (Aktif)
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="h-10 px-5 rounded-xl bg-[#FF6000] text-white text-xs font-semibold hover:bg-[#E55600] disabled:opacity-60 transition inline-flex items-center gap-1.5"
              >
                {savingProduct && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {savingProduct ? 'Kaydediliyor...' : 'Ürünü Kaydet'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ÜYE BİLGİLERİ & BAKİYE YÖNETİM MODALI */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200/80"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {`${editingUser.first_name || ''} ${editingUser.last_name || ''}`.trim() ||
                      editingUser.username}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      ROLE_BADGE_CLASSES[editingUser.role ?? 'user']
                    }`}
                  >
                    {ROLE_LABELS[editingUser.role ?? 'user']}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                  @{editingUser.username} · ID: {editingUser.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* İç Sekmeler */}
            <div className="px-6 pt-3 pb-0 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
              {(
                [
                  { key: 'profile', label: 'Üye Bilgileri & Rol', icon: SlidersHorizontal },
                  { key: 'balance', label: 'Bakiye Yönetimi', icon: Wallet },
                  { key: 'logs', label: `İşlem Geçmişi (${userLogs.length})`, icon: History },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = userModalTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setUserModalTab(tab.key)}
                    className={`pb-2.5 px-3 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 transition ${
                      active
                        ? 'border-[#FF6000] text-slate-900'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {/* TAB 1: PROFİL & ROL */}
              {userModalTab === 'profile' && (
                <form onSubmit={handleSaveUserProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Ad</span>
                      <input
                        type="text"
                        value={userForm.first_name}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, first_name: e.target.value }))
                        }
                        placeholder="Ad"
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Soyad</span>
                      <input
                        type="text"
                        value={userForm.last_name}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, last_name: e.target.value }))
                        }
                        placeholder="Soyad"
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Kullanıcı Adı</span>
                      <input
                        type="text"
                        required
                        value={userForm.username}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, username: e.target.value }))
                        }
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">E-posta</span>
                      <input
                        type="email"
                        value={userForm.email}
                        onChange={(e) => setUserForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="ornek@mail.com"
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Telefon</span>
                      <input
                        type="text"
                        value={userForm.phone}
                        onChange={(e) => setUserForm((f) => ({ ...f, phone: e.target.value }))}
                        placeholder="05XX XXX XX XX"
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Rol</span>
                      <select
                        value={userForm.role}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, role: e.target.value as UserRole }))
                        }
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#FF6000]"
                      >
                        <option value="user">Standart Üye</option>
                        <option value="vip">VIP Üye</option>
                        <option value="moderator">Moderatör</option>
                        <option value="admin">Yönetici</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Durum</span>
                      <select
                        value={userForm.status}
                        onChange={(e) =>
                          setUserForm((f) => ({
                            ...f,
                            status: e.target.value === 'passive' ? 'passive' : 'active',
                          }))
                        }
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#FF6000]"
                      >
                        <option value="active">Aktif</option>
                        <option value="passive">Pasif</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">VIP Seviye</span>
                      <input
                        type="number"
                        min="0"
                        value={userForm.vip_level}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, vip_level: e.target.value }))
                        }
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">İtibar Puanı</span>
                      <input
                        type="number"
                        min="0"
                        value={userForm.reputation_score}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, reputation_score: e.target.value }))
                        }
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none"
                      />
                    </label>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-3">
                    <p className="text-xs font-bold text-slate-700">Banka &amp; Adres Bilgileri</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs font-medium text-slate-600">Banka Adı</span>
                        <input
                          type="text"
                          value={userForm.bank_name}
                          onChange={(e) =>
                            setUserForm((f) => ({ ...f, bank_name: e.target.value }))
                          }
                          className="mt-1 w-full h-9 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#FF6000]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-600">Hesap Sahibi</span>
                        <input
                          type="text"
                          value={userForm.bank_holder_name}
                          onChange={(e) =>
                            setUserForm((f) => ({ ...f, bank_holder_name: e.target.value }))
                          }
                          className="mt-1 w-full h-9 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#FF6000]"
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">IBAN</span>
                      <input
                        type="text"
                        value={userForm.bank_iban}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, bank_iban: e.target.value.toUpperCase() }))
                        }
                        className="mt-1 w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono outline-none focus:border-[#FF6000]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Teslimat Adresi</span>
                      <textarea
                        rows={2}
                        value={userForm.shipping_address}
                        onChange={(e) =>
                          setUserForm((f) => ({ ...f, shipping_address: e.target.value }))
                        }
                        className="mt-1 w-full p-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#FF6000] resize-none"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      Kapat
                    </button>
                    <button
                      type="submit"
                      disabled={savingUser}
                      className="h-10 px-5 rounded-xl bg-[#FF6000] text-white text-xs font-semibold hover:bg-[#E55600] disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {savingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {savingUser ? 'Kaydediliyor...' : 'Üye Bilgilerini Kaydet'}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: BAKİYE YÖNETİMİ */}
              {userModalTab === 'balance' && (
                <form onSubmit={handleSaveUserBalance} className="space-y-4">
                  {/* Mevcut Bakiye Özet Kutusu */}
                  <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FF6000] to-[#FF8500] text-white flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] text-slate-300 font-medium">Mevcut Kullanılabilir Bakiye</p>
                      <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                        {formatTL(editingUser.balance)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-300 font-medium">İşlemdeki Tutar</p>
                      <p className="text-sm font-bold tabular-nums mt-0.5 text-slate-200">
                        {formatTL(editingUser.pending_balance)}
                      </p>
                    </div>
                  </div>

                  {/* Mod Seçici */}
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setBalanceMode('adjust');
                        setBalanceValue('');
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                        balanceMode === 'adjust'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      (+/-) Bakiye Ekle / Çıkar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBalanceMode('set');
                        setBalanceValue(String(editingUser.balance));
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                        balanceMode === 'set'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Doğrudan Tutara Ayarla
                    </button>
                  </div>

                  {/* Hızlı +/- Tutar Butonları */}
                  {balanceMode === 'adjust' && (
                    <div className="flex flex-wrap gap-1.5">
                      {[100, 250, 500, 1000, -100, -500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setBalanceValue(String(preset))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                            preset > 0
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                          }`}
                        >
                          {preset > 0 ? `+${preset} TL` : `${preset} TL`}
                        </button>
                      ))}
                    </div>
                  )}

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      {balanceMode === 'adjust'
                        ? 'Eklenecek / Çıkarılacak Tutar (TL) — Düşmek için eksi (-) girin'
                        : 'Yeni Hedef Bakiye Tutarı (TL)'}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min={balanceMode === 'set' ? '0' : undefined}
                      required
                      value={balanceValue}
                      onChange={(e) => setBalanceValue(e.target.value)}
                      placeholder={balanceMode === 'adjust' ? 'Örn: 500 veya -250' : 'Örn: 1500'}
                      className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm font-semibold tabular-nums outline-none transition"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      İşlem Açıklama Notu (İşlem geçmişine / fund_logs tablosuna kaydedilir)
                    </span>
                    <input
                      type="text"
                      required
                      value={balanceNote}
                      onChange={(e) => setBalanceNote(e.target.value)}
                      placeholder="Örn: Kampanya bonusu, manuel düzeltme, iade telafisi..."
                      className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#FF6000] text-sm outline-none transition"
                    />
                  </label>

                  {/* Canlı Hesaplama Önizlemesi */}
                  {previewBalanceCalc && balanceValue.trim() !== '' && (
                    <div
                      className={`rounded-2xl p-3.5 border text-xs flex items-center justify-between gap-2 ${
                        previewBalanceCalc.next < 0
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div>
                        <span className="text-slate-500">Değişim: </span>
                        <strong
                          className={
                            previewBalanceCalc.delta > 0
                              ? 'text-emerald-600'
                              : previewBalanceCalc.delta < 0
                                ? 'text-red-600'
                                : 'text-slate-700'
                          }
                        >
                          {formatFundChange(previewBalanceCalc.delta)} TL
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500">Yeni Bakiye: </span>
                        <strong className="text-sm tabular-nums">
                          {formatTL(previewBalanceCalc.next)}
                        </strong>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="submit"
                      disabled={savingBalance || !previewBalanceCalc?.valid}
                      className="h-10 px-5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center gap-1.5 transition"
                    >
                      {savingBalance && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {savingBalance ? 'Uygulanıyor...' : 'Bakiye İşlemini Uygula & Kaydet'}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: İŞLEM GEÇMİŞİ (fund_logs) */}
              {userModalTab === 'logs' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-600">
                      Son 50 Bakiye Hareketi (`fund_logs`)
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadSelectedUserLogs(editingUser.id)}
                      className="text-xs font-semibold text-[#FF6000] hover:underline inline-flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${loadingUserLogs ? 'animate-spin' : ''}`} />
                      Yenile
                    </button>
                  </div>

                  {loadingUserLogs ? (
                    <div className="py-12 flex justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
                    </div>
                  ) : userLogs.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                      Bu üye için henüz bakiye hareketi kaydı bulunmuyor.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                      {userLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-3.5 bg-white flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900">
                              {log.description}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {formatDateTime(log.created_at)}
                            </p>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <p
                              className={`text-xs font-extrabold ${
                                log.change_amount >= 0 ? 'text-emerald-600' : 'text-red-600'
                              }`}
                            >
                              {formatFundChange(log.change_amount)} TL
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Sonra: {formatTL(log.balance_after)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dekont Büyütme Modalı */}
      {previewReceipt && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewReceipt(null)}
        >
          <div className="relative max-w-2xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewReceipt(null)}
              className="absolute -top-10 right-0 text-white hover:text-slate-300 flex items-center gap-1 text-xs font-semibold"
            >
              <X className="w-5 h-5" /> Kapat
            </button>
            <img
              src={previewReceipt}
              alt="Ödeme Makbuzu"
              className="max-w-full max-h-[85vh] rounded-2xl object-contain bg-white shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
