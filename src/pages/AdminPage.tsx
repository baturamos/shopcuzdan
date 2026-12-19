import React, { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import { BRAND_NAME } from '../config/brand';
import type { Order, Product, SystemSettings, TransactionRecord, User } from '../types';
import { apiRequest, getAdminPassword, setAdminPassword } from '../utils/api';
import {
  formatDateTime,
  formatTL,
  getOrderStatusLabel,
  getTransactionStatusLabel,
} from '../utils/format';
import { useToast } from '../context/ToastContext';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'users' | 'finance' | 'settings';

interface DashboardStats {
  totalUsers: number;
  totalOrders: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  dailyVolume: number;
}

interface ProductFormState {
  id?: string;
  title: string;
  image_url: string;
  price: string;
  old_price: string;
  category: string;
  is_active: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  title: '',
  image_url: '',
  price: '',
  old_price: '',
  category: 'Genel',
  is_active: true,
};

export const AdminPage: React.FC = () => {
  const { showToast } = useToast();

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
    pendingDeposits: 0,
    pendingWithdrawals: 0,
    dailyVolume: 0,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [financeSubTab, setFinanceSubTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [settingsForm, setSettingsForm] = useState<SystemSettings>({
    deposit_bank_name: '',
    deposit_account_holder: '',
    deposit_iban: '',
    support_url: '',
    about_us: '',
    faq_json: '',
  });

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userForm, setUserForm] = useState({
    balance: '',
    vip_level: '0',
    reputation_score: '100',
    status: 'active' as 'active' | 'passive',
  });
  const [savingUser, setSavingUser] = useState(false);

  const [previewReceipt, setPreviewReceipt] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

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
  const openCreateProduct = () => {
    setProductForm(EMPTY_PRODUCT_FORM);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setProductForm({
      id: p.id,
      title: p.title,
      image_url: p.image_url,
      price: String(p.price),
      old_price: p.old_price !== null ? String(p.old_price) : '',
      category: p.category,
      is_active: p.is_active,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        id: productForm.id,
        title: productForm.title,
        image_url: productForm.image_url,
        price: Number(productForm.price),
        old_price: productForm.old_price.trim() ? Number(productForm.old_price) : null,
        category: productForm.category,
        is_active: productForm.is_active,
      };
      await apiRequest('/api/admin/products', {
        method: productForm.id ? 'PATCH' : 'POST',
        admin: true,
        body: JSON.stringify(payload),
      });
      showToast(productForm.id ? 'Ürün güncellendi' : 'Ürün eklendi', 'success');
      setProductModalOpen(false);
      await loadTabData('products');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ürün kaydedilemedi.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Bu ürünü silmek istediğinizden emin misiniz?')) return;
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

  // User edit
  const openEditUser = (u: User) => {
    setEditingUser(u);
    setUserForm({
      balance: String(u.balance),
      vip_level: String(u.vip_level),
      reputation_score: String(u.reputation_score),
      status: u.status,
    });
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      await apiRequest('/api/admin/users', {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({
          id: editingUser.id,
          balance: Number(userForm.balance),
          vip_level: Number(userForm.vip_level),
          reputation_score: Number(userForm.reputation_score),
          status: userForm.status,
        }),
      });
      showToast('Üye bilgileri güncellendi', 'success');
      setEditingUser(null);
      await loadTabData('users', userSearch);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Üye güncellenemedi.', 'error');
    } finally {
      setSavingUser(false);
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
      showToast('Sistem ayarları kaydedildi', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ayarlar kaydedilemedi.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#111827]" />
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-4">
        <form
          onSubmit={handleAdminLogin}
          className="w-full max-w-sm bg-white rounded-3xl p-7 shadow-sm border border-gray-100 space-y-5"
        >
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#111827] text-white flex items-center justify-center mb-3">
              <Shield className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#111827]">{BRAND_NAME} Yönetim Paneli</h1>
            <p className="text-xs text-gray-500 mt-1">
              Devam etmek için yönetici şifresini girin
            </p>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-gray-600">Yönetici Şifresi</span>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="••••••••••••"
              autoFocus
              className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-gray-200 focus:border-[#111827] outline-none text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full h-11 rounded-full bg-[#111827] text-white font-semibold text-sm hover:bg-black transition disabled:opacity-60"
          >
            {loggingIn ? 'Doğrulanıyor...' : 'Giriş Yap'}
          </button>

          <div className="text-center">
            <Link to="/" className="text-xs text-gray-400 hover:text-gray-600">
              Mağazaya Dön
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const navItems: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'dashboard', label: 'Özet', icon: LayoutDashboard },
    { key: 'products', label: 'Ürünler', icon: Package },
    { key: 'orders', label: 'Siparişler', icon: ShoppingBag },
    { key: 'users', label: 'Üyeler', icon: Users },
    { key: 'finance', label: 'Finansal Onaylar', icon: Wallet },
    { key: 'settings', label: 'Sistem Ayarları', icon: Settings },
  ];

  const filteredTransactions = transactions.filter((t) => t.type === financeSubTab);

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#111827]">
      {/* Üst Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200/80 px-4 lg:px-8 h-15 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#111827] text-white flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-[#111827]">{BRAND_NAME} Admin</h1>
            <p className="text-[11px] text-gray-400">Yönetim ve Onay Merkezi</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadTabData(activeTab, activeTab === 'users' ? userSearch : '')}
            className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Yenile</span>
          </button>
          <Link
            to="/"
            className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center"
          >
            Mağaza
          </Link>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="h-9 px-3 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Çıkış</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
        {/* Sol Menü */}
        <aside className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#111827] text-white shadow-sm'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Ana İçerik */}
        <main className="min-w-0 space-y-5">
          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold">Genel Bakış</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
                {[
                  { label: 'Toplam Üye', value: String(stats.totalUsers), accent: 'text-[#111827]' },
                  {
                    label: 'Bekleyen Yükleme',
                    value: String(stats.pendingDeposits),
                    accent: 'text-[#2563EB]',
                  },
                  {
                    label: 'Bekleyen Çekim',
                    value: String(stats.pendingWithdrawals),
                    accent: 'text-amber-600',
                  },
                  {
                    label: 'Toplam Sipariş',
                    value: String(stats.totalOrders),
                    accent: 'text-[#111827]',
                  },
                  {
                    label: 'Günlük İşlem Hacmi',
                    value: formatTL(stats.dailyVolume),
                    accent: 'text-[#10B981]',
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs"
                  >
                    <p className="text-xs text-gray-500 font-medium">{card.label}</p>
                    <p className={`text-2xl font-extrabold mt-2 ${card.accent}`}>{card.value}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 2. ÜRÜN YÖNETİMİ */}
          {activeTab === 'products' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Ürün Yönetimi ({products.length})</h2>
                <button
                  type="button"
                  onClick={openCreateProduct}
                  className="h-10 px-4 rounded-xl bg-[#111827] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-black"
                >
                  <Plus className="w-4 h-4" />
                  Yeni Ürün Ekle
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-100 text-gray-500">
                      <tr>
                        <th className="py-3 px-4">Ürün</th>
                        <th className="py-3 px-4">Kategori</th>
                        <th className="py-3 px-4">Fiyat</th>
                        <th className="py-3 px-4">Eski Fiyat</th>
                        <th className="py-3 px-4">Durum</th>
                        <th className="py-3 px-4 text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-gray-50/70">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-[220px]">
                              <img
                                src={p.image_url}
                                alt={p.title}
                                className="w-11 h-11 rounded-lg object-cover bg-gray-100 shrink-0"
                              />
                              <span className="font-medium text-[#111827] line-clamp-2">
                                {p.title}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-500">{p.category}</td>
                          <td className="py-3 px-4 font-bold">{formatTL(p.price)}</td>
                          <td className="py-3 px-4 text-gray-400">
                            {p.old_price ? formatTL(p.old_price) : '-'}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                p.is_active
                                  ? 'bg-emerald-50 text-[#10B981]'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {p.is_active ? 'Aktif' : 'Pasif'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700"
                                title="Düzenle"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-2 rounded-lg border border-red-200 hover:bg-red-50 text-red-600"
                                title="Sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* 3. SİPARİŞ YÖNETİMİ */}
          {activeTab === 'orders' && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold">Sipariş Yönetimi ({orders.length})</h2>
              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-100 text-gray-500">
                      <tr>
                        <th className="py-3 px-4">Sipariş No / Tarih</th>
                        <th className="py-3 px-4">Üye</th>
                        <th className="py-3 px-4">Ürün</th>
                        <th className="py-3 px-4">Tutar</th>
                        <th className="py-3 px-4">Durum Güncelle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {orders.map((o) => (
                        <tr key={o.id} className="hover:bg-gray-50/70">
                          <td className="py-3 px-4">
                            <p className="font-mono font-semibold text-[#111827]">{o.order_no}</p>
                            <p className="text-[11px] text-gray-400 mt-0.5">
                              {formatDateTime(o.created_at)}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-medium">{o.username}</td>
                          <td className="py-3 px-4">
                            <p className="max-w-[220px] truncate font-medium">
                              {o.product?.title ?? '-'}
                            </p>
                            <p className="text-[11px] text-gray-400">Adet: x{o.quantity}</p>
                          </td>
                          <td className="py-3 px-4 font-bold">{formatTL(o.total_price)}</td>
                          <td className="py-3 px-4">
                            <select
                              value={o.status}
                              onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                              className="h-8 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-medium outline-none focus:border-[#111827]"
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* 4. ÜYE YÖNETİMİ */}
          {activeTab === 'users' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Üye Yönetimi ({users.length})</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Kullanıcı adı veya davet kodu..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-gray-200 text-xs outline-none focus:border-[#111827]"
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-100 text-gray-500">
                      <tr>
                        <th className="py-3 px-4">Kullanıcı</th>
                        <th className="py-3 px-4">Bakiye</th>
                        <th className="py-3 px-4">İşlemdeki</th>
                        <th className="py-3 px-4">VIP / İtibar</th>
                        <th className="py-3 px-4">Durum</th>
                        <th className="py-3 px-4 text-right">Düzenle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-gray-50/70">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#111827]">{u.username}</p>
                            <p className="text-[11px] text-gray-400 font-mono">
                              Kod: {u.invite_code}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-bold text-[#10B981]">
                            {formatTL(u.balance)}
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {formatTL(u.pending_balance)}
                          </td>
                          <td className="py-3 px-4">
                            VIP {u.vip_level} · {u.reputation_score} Puan
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                u.status === 'active'
                                  ? 'bg-emerald-50 text-[#10B981]'
                                  : 'bg-red-50 text-red-600'
                              }`}
                            >
                              {u.status === 'active' ? 'Aktif' : 'Pasif'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="px-3 h-8 rounded-lg border border-gray-200 hover:bg-gray-100 text-xs font-medium"
                            >
                              Yönet
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* 5. FİNANSAL ONAYLAR */}
          {activeTab === 'finance' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h2 className="text-lg font-bold">Finansal Onaylar</h2>
                <div className="inline-flex bg-white rounded-xl p-1 border border-gray-200">
                  <button
                    type="button"
                    onClick={() => setFinanceSubTab('deposit')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      financeSubTab === 'deposit'
                        ? 'bg-[#111827] text-white'
                        : 'text-gray-600 hover:text-[#111827]'
                    }`}
                  >
                    Yükleme Talepleri
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinanceSubTab('withdraw')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      financeSubTab === 'withdraw'
                        ? 'bg-[#111827] text-white'
                        : 'text-gray-600 hover:text-[#111827]'
                    }`}
                  >
                    Çekim Talepleri
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 border-b border-gray-100 text-gray-500">
                      <tr>
                        <th className="py-3 px-4">Üye / Tarih</th>
                        <th className="py-3 px-4">Tutar</th>
                        <th className="py-3 px-4">
                          {financeSubTab === 'deposit' ? 'Gönderen IBAN & Dekont' : 'Banka Bilgisi'}
                        </th>
                        <th className="py-3 px-4">Durum</th>
                        <th className="py-3 px-4 text-right">Onay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-gray-400">
                            Kayıt bulunmuyor.
                          </td>
                        </tr>
                      ) : (
                        filteredTransactions.map((tx) => {
                          const bankInfo = tx.bank_snapshot_json || tx.user_bank;
                          return (
                            <tr key={tx.id} className="hover:bg-gray-50/70">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#111827]">{tx.username}</p>
                                <p className="text-[11px] text-gray-400">
                                  {formatDateTime(tx.created_at)}
                                </p>
                              </td>
                              <td
                                className={`py-3 px-4 font-extrabold ${
                                  tx.type === 'deposit' ? 'text-[#10B981]' : 'text-[#111827]'
                                }`}
                              >
                                {formatTL(tx.amount)}
                              </td>
                              <td className="py-3 px-4">
                                {tx.type === 'deposit' ? (
                                  <div className="space-y-1">
                                    <p className="font-mono text-[11px] text-gray-600">
                                      {tx.sender_iban || '-'}
                                    </p>
                                    {tx.receipt_url && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewReceipt(tx.receipt_url)}
                                        className="inline-flex items-center gap-1 text-[#2563EB] font-semibold hover:underline"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        Dekontu Gör
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-0.5 text-[11.5px]">
                                    <p className="font-semibold text-[#111827]">
                                      {bankInfo?.bank_name || '-'} ·{' '}
                                      {bankInfo?.bank_holder_name || '-'}
                                    </p>
                                    <p className="font-mono text-gray-500">
                                      {bankInfo?.bank_iban || '-'}
                                    </p>
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full font-semibold ${
                                    tx.status === 'approved'
                                      ? 'bg-emerald-50 text-[#10B981]'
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
                                      onClick={() => handleTransactionAction(tx.id, 'approve')}
                                      className="px-3 h-8 rounded-lg bg-[#10B981] text-white font-semibold hover:bg-emerald-600 inline-flex items-center gap-1"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      Onayla
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleTransactionAction(tx.id, 'reject')}
                                      className="px-3 h-8 rounded-lg bg-red-50 text-red-600 font-semibold hover:bg-red-100 inline-flex items-center gap-1"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      Reddet
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-gray-400">Tamamlandı</span>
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

          {/* 6. SİSTEM AYARLARI */}
          {activeTab === 'settings' && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold">Sistem Ayarları</h2>
              <form
                onSubmit={handleSaveSettings}
                className="bg-white rounded-2xl p-6 border border-gray-100 space-y-4 max-w-2xl"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-medium text-gray-600">Yatırım Banka Adı</span>
                    <input
                      type="text"
                      value={settingsForm.deposit_bank_name ?? ''}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, deposit_bank_name: e.target.value }))
                      }
                      className="mt-1.5 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-gray-600">Alıcı İsmi</span>
                    <input
                      type="text"
                      value={settingsForm.deposit_account_holder ?? ''}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          deposit_account_holder: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-gray-600">Yatırım IBAN Numarası</span>
                  <input
                    type="text"
                    value={settingsForm.deposit_iban ?? ''}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, deposit_iban: e.target.value }))
                    }
                    className="mt-1.5 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm font-mono outline-none focus:border-[#111827]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-gray-600">
                    Müşteri Hizmetleri Linki (WhatsApp / Telegram / E-posta)
                  </span>
                  <input
                    type="text"
                    value={settingsForm.support_url ?? ''}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, support_url: e.target.value }))
                    }
                    placeholder="https://wa.me/905550000000"
                    className="mt-1.5 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-gray-600">Hakkımızda Metni</span>
                  <textarea
                    rows={4}
                    value={settingsForm.about_us ?? ''}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, about_us: e.target.value }))
                    }
                    className="mt-1.5 w-full p-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-gray-600">
                    SSS Metni (JSON dizi formatı: [{`{"q":"Soru","a":"Cevap"}`}])
                  </span>
                  <textarea
                    rows={6}
                    value={settingsForm.faq_json ?? ''}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, faq_json: e.target.value }))
                    }
                    className="mt-1.5 w-full p-3 rounded-xl border border-gray-200 text-xs font-mono outline-none focus:border-[#111827]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="h-11 px-6 rounded-full bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition disabled:opacity-60"
                >
                  {savingSettings ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
                </button>
              </form>
            </section>
          )}
        </main>
      </div>

      {/* Ürün Ekle/Düzenle Modalı */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setProductModalOpen(false)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {productForm.id ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Ürün Başlığı</span>
              <input
                type="text"
                required
                value={productForm.title}
                onChange={(e) => setProductForm((f) => ({ ...f, title: e.target.value }))}
                className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Görsel URL</span>
              <input
                type="url"
                required
                value={productForm.image_url}
                onChange={(e) => setProductForm((f) => ({ ...f, image_url: e.target.value }))}
                placeholder="https://..."
                className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Güncel Fiyat (TL)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-gray-600">Eski Fiyat (TL)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={productForm.old_price}
                  onChange={(e) => setProductForm((f) => ({ ...f, old_price: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Kategori</span>
                <input
                  type="text"
                  value={productForm.category}
                  onChange={(e) => setProductForm((f) => ({ ...f, category: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                />
              </label>

              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.is_active}
                  onChange={(e) => setProductForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="w-4 h-4 accent-[#111827]"
                />
                <span className="text-xs font-medium text-gray-700">Satışta (Aktif)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="h-10 px-4 rounded-xl border border-gray-200 text-xs font-medium"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="h-10 px-5 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-black disabled:opacity-60"
              >
                {savingProduct ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Üye Düzenleme Modalı */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditingUser(null)}
        >
          <form
            onSubmit={handleSaveUser}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Üye Düzenle: {editingUser.username}</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Bakiye (TL)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={userForm.balance}
                onChange={(e) => setUserForm((f) => ({ ...f, balance: e.target.value }))}
                className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-gray-600">VIP Seviyesi</span>
                <input
                  type="number"
                  min="0"
                  value={userForm.vip_level}
                  onChange={(e) => setUserForm((f) => ({ ...f, vip_level: e.target.value }))}
                  className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-gray-600">İtibar Puanı</span>
                <input
                  type="number"
                  min="0"
                  value={userForm.reputation_score}
                  onChange={(e) =>
                    setUserForm((f) => ({ ...f, reputation_score: e.target.value }))
                  }
                  className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#111827]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-gray-600">Hesap Durumu</span>
              <select
                value={userForm.status}
                onChange={(e) =>
                  setUserForm((f) => ({
                    ...f,
                    status: e.target.value === 'passive' ? 'passive' : 'active',
                  }))
                }
                className="mt-1 w-full h-10 px-3 rounded-xl border border-gray-200 text-sm bg-white outline-none focus:border-[#111827]"
              >
                <option value="active">Aktif</option>
                <option value="passive">Pasif</option>
              </select>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="h-10 px-4 rounded-xl border border-gray-200 text-xs font-medium"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="h-10 px-5 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-black disabled:opacity-60"
              >
                {savingUser ? 'Kaydediliyor...' : 'Güncelle'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dekont Büyütme Modalı */}
      {previewReceipt && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewReceipt(null)}
        >
          <div className="relative max-w-2xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewReceipt(null)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 flex items-center gap-1 text-xs font-medium"
            >
              <X className="w-5 h-5" /> Kapat
            </button>
            <img
              src={previewReceipt}
              alt="Ödeme Makbuzu"
              className="max-w-full max-h-[85vh] rounded-2xl object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
