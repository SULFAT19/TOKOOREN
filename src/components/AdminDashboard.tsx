import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  formatDateId,
  formatRupiah,
  parseCsvLine,
  productsToCsv,
} from '../lib/format';
import type {
  AdminOverviewData,
  Product,
  StoreData,
  StoreSettings,
  Testimonial,
} from '../types/store';
import { AdminProductModal } from './AdminProductModal';
import { AdminSettingsPanel } from './AdminSettingsPanel';
import { AdminSheetsPanel } from './AdminSheetsPanel';
import { AdminTestimonialModal } from './AdminTestimonialModal';
import { ConfirmModal } from './ConfirmModal';
import { SafeImage } from './SafeImage';

type AdminTab = 'ringkasan' | 'produk' | 'testimoni' | 'kategori' | 'sheets' | 'pengaturan';

interface AdminDashboardProps {
  token: string;
  username: string;
  storeData: AdminOverviewData;
  onStoreUpdate: (next: AdminOverviewData) => void;
  onLogout: () => void;
  onClose: () => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const NAV_TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'produk', label: 'Produk', icon: Package },
  { id: 'testimoni', label: 'Testimoni', icon: MessageSquareQuote },
  { id: 'kategori', label: 'Kategori', icon: FolderKanban },
  { id: 'sheets', label: 'Google Sheets', icon: Table2 },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export function AdminDashboard({
  token,
  username,
  storeData,
  onStoreUpdate,
  onLogout,
  onClose,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('ringkasan');
  const [productQuery, setProductQuery] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('Semua');
  const [testimonialQuery, setTestimonialQuery] = useState('');

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [testimonialModalOpen, setTestimonialModalOpen] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const [saving, setSaving] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<{ index: number; value: string } | null>(null);

  const csvInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !productModalOpen && !testimonialModalOpen && !confirmState) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose, productModalOpen, testimonialModalOpen, confirmState]);

  const handleApiError = (err: unknown) => {
    const status = (err as { status?: number })?.status;
    if (status === 401) {
      onNotify('Sesi admin berakhir. Silakan login kembali.', 'error');
      onLogout();
      return;
    }
    onNotify(err instanceof Error ? err.message : 'Terjadi kesalahan.', 'error');
  };

  const metrics = useMemo(() => {
    const totalProducts = storeData.products.length;
    const activeProducts = storeData.products.filter((p) => p.active).length;
    const lowStockProducts = storeData.products.filter((p) => p.stock <= 5).length;
    const totalTestimonials = storeData.testimonials.length;
    const avgRating =
      totalTestimonials > 0
        ? (storeData.testimonials.reduce((sum, t) => sum + t.rating, 0) / totalTestimonials).toFixed(1)
        : '0.0';
    return {
      totalProducts,
      activeProducts,
      lowStockProducts,
      totalTestimonials,
      avgRating,
      totalCategories: storeData.categories.length,
    };
  }, [storeData]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return storeData.products.filter((p) => {
      const matchCat = productCategoryFilter === 'Semua' || p.category === productCategoryFilter;
      const matchQuery = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [storeData.products, productQuery, productCategoryFilter]);

  const filteredTestimonials = useMemo(() => {
    const q = testimonialQuery.trim().toLowerCase();
    return storeData.testimonials.filter(
      (t) =>
        !q ||
        t.customerName.toLowerCase().includes(q) ||
        t.comment.toLowerCase().includes(q) ||
        t.productName.toLowerCase().includes(q)
    );
  }, [storeData.testimonials, testimonialQuery]);

  // --- Products CRUD ---
  const handleSaveProduct = async (payload: Partial<Product>, existingId?: string) => {
    setSaving(true);
    try {
      const res = existingId
        ? await api.updateProduct(token, existingId, payload)
        : await api.createProduct(token, payload);
      onStoreUpdate(res.store);
      setProductModalOpen(false);
      setEditingProduct(null);
      onNotify(
        existingId ? 'Produk diperbarui dan disinkronkan.' : 'Produk ditambahkan dan disinkronkan.',
        'success'
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleProduct = async (product: Product, field: 'active' | 'featured') => {
    try {
      const res = await api.updateProduct(token, product.id, {
        ...product,
        [field]: !product[field],
      });
      onStoreUpdate(res.store);
      onNotify('Status produk diperbarui.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleDuplicateProduct = async (product: Product) => {
    try {
      const res = await api.createProduct(token, {
        ...product,
        id: undefined,
        name: `${product.name} (Salinan)`,
        featured: false,
      });
      onStoreUpdate(res.store);
      onNotify('Produk berhasil diduplikasi.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const requestDeleteProduct = (product: Product) => {
    setConfirmState({
      title: 'Hapus Produk?',
      description: `Produk "${product.name}" akan dihapus dari katalog dan Google Spreadsheet.`,
      confirmLabel: 'Hapus Produk',
      destructive: true,
      onConfirm: async () => {
        const res = await api.deleteProduct(token, product.id);
        onStoreUpdate(res.store);
        onNotify('Produk berhasil dihapus.', 'success');
      },
    });
  };

  const handleExportCsv = () => {
    const csv = productsToCsv(storeData.products);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `produk-toko-oren-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('File CSV produk berhasil diunduh.', 'success');
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rawText = await file.text();
      const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        onNotify('File CSV minimal memiliki baris header dan 1 baris produk.', 'error');
        return;
      }
      const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
      const items: Partial<Product>[] = lines.slice(1).map((line) => {
        const cols = parseCsvLine(line);
        const get = (key: string) => {
          const idx = headers.indexOf(key.toLowerCase());
          return idx >= 0 ? (cols[idx] || '').trim() : '';
        };
        const compareVal = get('compareAtPrice');
        return {
          id: get('id') || undefined,
          name: get('name'),
          category: get('category') || 'Umum',
          price: Number(get('price')) || 0,
          compareAtPrice: compareVal ? Number(compareVal) : undefined,
          stock: Number(get('stock')) || 0,
          imageUrl: get('imageUrl'),
          description: get('description'),
          label: get('label') || undefined,
          featured: get('featured').toLowerCase() !== 'false',
          active: get('active').toLowerCase() !== 'false',
        };
      });

      const res = await api.bulkImportProducts(token, items);
      onStoreUpdate(res.store);
      onNotify(`Impor CSV selesai: ${res.added} ditambah, ${res.updated} diperbarui.`, 'success');
    } catch (err) {
      handleApiError(err);
    } finally {
      e.target.value = '';
    }
  };

  // --- Testimonials CRUD ---
  const handleSaveTestimonial = async (payload: Partial<Testimonial>, existingId?: string) => {
    setSaving(true);
    try {
      const res = existingId
        ? await api.updateTestimonial(token, existingId, payload)
        : await api.createTestimonial(token, payload);
      onStoreUpdate(res.store);
      setTestimonialModalOpen(false);
      setEditingTestimonial(null);
      onNotify(existingId ? 'Testimoni diperbarui.' : 'Testimoni baru ditambahkan.', 'success');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const requestDeleteTestimonial = (testimonial: Testimonial) => {
    setConfirmState({
      title: 'Hapus Testimoni?',
      description: `Ulasan dari "${testimonial.customerName}" akan dihapus dari halaman testimoni.`,
      confirmLabel: 'Hapus Testimoni',
      destructive: true,
      onConfirm: async () => {
        const res = await api.deleteTestimonial(token, testimonial.id);
        onStoreUpdate(res.store);
        onNotify('Testimoni berhasil dihapus.', 'success');
      },
    });
  };

  // --- Categories CRUD ---
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) return;
    if (storeData.categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      onNotify('Kategori tersebut sudah ada.', 'error');
      return;
    }
    try {
      const res = await api.updateCategories(token, [...storeData.categories, clean]);
      onStoreUpdate(res.store);
      setNewCategoryName('');
      onNotify('Kategori berhasil ditambahkan.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleRenameCategory = async () => {
    if (!editingCategory) return;
    const clean = editingCategory.value.trim();
    if (!clean) return;
    const next = storeData.categories.map((c, i) => (i === editingCategory.index ? clean : c));
    try {
      const res = await api.updateCategories(token, next);
      onStoreUpdate(res.store);
      setEditingCategory(null);
      onNotify('Nama kategori diperbarui.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const requestDeleteCategory = (cat: string) => {
    setConfirmState({
      title: 'Hapus Kategori?',
      description: `Kategori "${cat}" akan dihapus dari daftar filter toko.`,
      confirmLabel: 'Hapus Kategori',
      destructive: true,
      onConfirm: async () => {
        const res = await api.updateCategories(
          token,
          storeData.categories.filter((c) => c !== cat)
        );
        onStoreUpdate(res.store);
        onNotify('Kategori dihapus.', 'success');
      },
    });
  };

  // --- Google Sheets Apps Script Handlers ---
  const handleSaveSheetConfig = async (url: string, secret: string) => {
    try {
      const res = await api.updateSheetsConfig(token, { url, secret });
      onStoreUpdate({ ...storeData, sheetStatus: res.sheetStatus });
      onNotify('Konfigurasi Google Apps Script berhasil disimpan.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleTestSheetConnection = async (url: string, secret: string) => {
    try {
      const res = await api.testSheetsConnection(token, { url, secret });
      onStoreUpdate({ ...storeData, sheetStatus: res.sheetStatus });
      onNotify('Berhasil terhubung ke Google Spreadsheet.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handlePushToSheets = async () => {
    try {
      const res = await api.pushToSheets(token);
      onStoreUpdate(res.overview);
      onNotify('Seluruh data berhasil dikirim ke Google Spreadsheet.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handlePullFromSheets = async () => {
    try {
      const res = await api.pullFromSheets(token);
      onStoreUpdate(res.overview);
      onNotify('Data terbaru berhasil ditarik dari Google Spreadsheet.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  // --- Settings / Password / Backup ---
  const handleSaveSettings = async (next: Partial<StoreSettings>) => {
    setSaving(true);
    try {
      const res = await api.updateSettings(token, next);
      onStoreUpdate(res.store);
      onNotify('Seluruh pengaturan toko berhasil disimpan.', 'success');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (payload: {
    currentPassword: string;
    newPassword: string;
    newUsername?: string;
  }) => {
    try {
      await api.changePassword(token, payload);
      onNotify('Kredensial admin berhasil diperbarui.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleImportJson = async (data: Partial<StoreData>) => {
    try {
      const res = await api.importBackup(token, data);
      onStoreUpdate(res.store);
      onNotify('Data cadangan JSON berhasil dipulihkan.', 'success');
    } catch (err) {
      handleApiError(err);
    }
  };

  const requestResetStore = () => {
    setConfirmState({
      title: 'Reset Seluruh Data Toko?',
      description: 'Seluruh produk, testimoni, kategori, dan pengaturan akan dikembalikan ke bawaan awal.',
      confirmLabel: 'Reset Sekarang',
      destructive: true,
      onConfirm: async () => {
        const res = await api.resetStore(token);
        onStoreUpdate(res.store);
        onNotify('Data toko berhasil direset ke bawaan awal.', 'success');
      },
    });
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err) {
      handleApiError(err);
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[55] bg-[#FAFAFA] flex flex-col animate-fade-in overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Dasbor Administrator"
    >
      {/* Overlay Top Bar */}
      <div className="bg-white border-b border-black/[0.08] px-4 sm:px-6 h-14 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-bold text-base text-zinc-900 truncate">
            Admin {storeData.settings.storeName}
          </span>
          <span className="hidden sm:inline text-xs text-zinc-400">·</span>
          <span className="hidden sm:inline text-xs text-zinc-500 truncate">
            {storeData.sheetStatus.configured
              ? 'Database: Google Spreadsheet (Apps Script)'
              : 'Mode lokal (belum terhubung Apps Script)'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
            aria-label="Tutup dasbor admin"
          >
            <X className="w-4 h-4" />
            <span>Tutup</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
            {/* Sidebar Navigation */}
            <aside className="w-full lg:w-56 shrink-0 lg:sticky lg:top-0 space-y-4">
              <div className="bg-white rounded-xl border border-black/[0.08] p-3 space-y-1">
                <div className="px-3 pb-2.5 mb-1.5 border-b border-black/[0.06] hidden lg:block">
                  <div className="text-[11px] text-zinc-500">Administrator</div>
                  <div className="text-sm font-bold text-zinc-900 truncate">{username}</div>
                </div>

                <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0" aria-label="Menu Dasbor Admin">
                  {NAV_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-brand text-brand-contrast font-semibold'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Main Workspace */}
            <div className="flex-1 min-w-0 w-full space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
                    {activeTab === 'ringkasan' && 'Ringkasan Toko'}
                    {activeTab === 'produk' && 'Manajemen Produk'}
                    {activeTab === 'testimoni' && 'Testimoni Pembeli'}
                    {activeTab === 'kategori' && 'Kelola Kategori'}
                    {activeTab === 'sheets' && 'Database Google Spreadsheet'}
                    {activeTab === 'pengaturan' && 'Pengaturan Toko Lengkap'}
                  </h1>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {activeTab === 'ringkasan' && 'Kelola seluruh produk, testimoni, dan tampilan toko dari satu tempat.'}
                    {activeTab === 'produk' && 'Tambah, ubah gambar, harga, stok, atau ekspor/impor CSV.'}
                    {activeTab === 'testimoni' && 'Edit ulasan pembeli yang tampil di beranda dan halaman testimoni.'}
                    {activeTab === 'kategori' && 'Atur kategori untuk mempermudah filter produk oleh pembeli.'}
                    {activeTab === 'sheets' && 'Hubungkan Google Apps Script agar seluruh database tersimpan di Spreadsheet.'}
                    {activeTab === 'pengaturan' && 'Ubah nama toko, warna tema, hero, banner, WhatsApp, dan cadangan data.'}
                  </p>
                </div>

                {activeTab === 'produk' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input ref={csvInputRef} type="file" accept=".csv,text/csv" onChange={handleImportCsv} className="hidden" />
                    <button
                      type="button"
                      onClick={() => csvInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-black/15 bg-white text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Impor CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-black/15 bg-white text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Ekspor CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(null);
                        setProductModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Produk</span>
                    </button>
                  </div>
                )}

                {activeTab === 'testimoni' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTestimonial(null);
                      setTestimonialModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast cursor-pointer self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Testimoni</span>
                  </button>
                )}
              </div>

              {/* TAB: RINGKASAN */}
              {activeTab === 'ringkasan' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl border border-black/[0.08] p-5">
                      <div className="text-xs font-medium text-zinc-500">Total Produk</div>
                      <div className="mt-2 text-2xl font-bold text-zinc-900 font-mono tabular-nums">
                        {metrics.totalProducts}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500 tabular-nums">
                        {metrics.activeProducts} aktif di toko
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-black/[0.08] p-5">
                      <div className="text-xs font-medium text-zinc-500">Stok Menipis</div>
                      <div className="mt-2 text-2xl font-bold text-zinc-900 font-mono tabular-nums">
                        {metrics.lowStockProducts}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500">Produk stok ≤ 5 pcs</div>
                    </div>

                    <div className="bg-white rounded-xl border border-black/[0.08] p-5">
                      <div className="text-xs font-medium text-zinc-500">Ulasan Pembeli</div>
                      <div className="mt-2 text-2xl font-bold text-zinc-900 font-mono tabular-nums">
                        {metrics.totalTestimonials}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500 tabular-nums">
                        Rata-rata {metrics.avgRating} / 5.0
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-black/[0.08] p-5">
                      <div className="text-xs font-medium text-zinc-500">Kategori</div>
                      <div className="mt-2 text-2xl font-bold text-zinc-900 font-mono tabular-nums">
                        {metrics.totalCategories}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500">
                        {storeData.sheetStatus.configured ? 'Tersambung Sheets' : 'Mode lokal'}
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-black/[0.08] p-6 space-y-4">
                    <h2 className="text-base font-bold text-zinc-900">Aksi Cepat</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('produk');
                          setEditingProduct(null);
                          setProductModalOpen(true);
                        }}
                        className="flex items-center justify-between px-4 py-3.5 rounded-lg bg-brand-soft text-brand font-semibold text-sm hover:opacity-90 cursor-pointer"
                      >
                        <span>Tambah Produk</span>
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('testimoni');
                          setEditingTestimonial(null);
                          setTestimonialModalOpen(true);
                        }}
                        className="flex items-center justify-between px-4 py-3.5 rounded-lg border border-black/10 text-zinc-800 font-medium text-sm hover:bg-zinc-50 cursor-pointer"
                      >
                        <span>Tambah Testimoni</span>
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('sheets')}
                        className="flex items-center justify-between px-4 py-3.5 rounded-lg border border-black/10 text-zinc-800 font-medium text-sm hover:bg-zinc-50 cursor-pointer"
                      >
                        <span>Atur Google Sheets</span>
                        <Table2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('pengaturan')}
                        className="flex items-center justify-between px-4 py-3.5 rounded-lg border border-black/10 text-zinc-800 font-medium text-sm hover:bg-zinc-50 cursor-pointer"
                      >
                        <span>Edit Tema & Teks</span>
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: PRODUK */}
              {activeTab === 'produk' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={productQuery}
                        onChange={(e) => setProductQuery(e.target.value)}
                        placeholder="Cari nama produk atau kategori..."
                        className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                      />
                    </div>
                    <select
                      value={productCategoryFilter}
                      onChange={(e) => setProductCategoryFilter(e.target.value)}
                      className="px-3.5 py-2 text-sm bg-white border border-black/15 rounded-lg focus:outline-none focus:border-brand"
                    >
                      <option value="Semua">Semua Kategori</option>
                      {storeData.categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-black/[0.08] bg-zinc-50/70 text-xs font-semibold text-zinc-600">
                            <th className="py-3.5 px-4">Produk</th>
                            <th className="py-3.5 px-4">Kategori</th>
                            <th className="py-3.5 px-4 text-right">Harga</th>
                            <th className="py-3.5 px-4 text-right">Stok</th>
                            <th className="py-3.5 px-4">Status</th>
                            <th className="py-3.5 px-4 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.06] text-sm">
                          {filteredProducts.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-12 text-center text-zinc-500">
                                Tidak ada produk yang cocok.
                              </td>
                            </tr>
                          ) : (
                            filteredProducts.map((product) => (
                              <tr key={product.id} className="hover:bg-zinc-50/60 transition-colors">
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-3 min-w-[220px]">
                                    <div className="w-14 aspect-[4/3] rounded-md overflow-hidden bg-[#F3F2EF] shrink-0">
                                      <SafeImage src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="font-semibold text-zinc-900 truncate max-w-[260px]">
                                        {product.name}
                                      </div>
                                      <div className="text-xs text-zinc-500">
                                        {product.featured ? 'Unggulan' : 'Standar'}
                                        {product.label ? ` · ${product.label}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-zinc-600 whitespace-nowrap">{product.category}</td>
                                <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-zinc-900 whitespace-nowrap">
                                  {formatRupiah(product.price)}
                                </td>
                                <td
                                  className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                                    product.stock <= 5 ? 'text-red-600 font-semibold' : 'text-zinc-700'
                                  }`}
                                >
                                  {product.stock}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleProduct(product, 'active')}
                                    className={`text-xs font-semibold cursor-pointer hover:underline ${
                                      product.active ? 'text-emerald-700' : 'text-zinc-500'
                                    }`}
                                  >
                                    {product.active ? 'Aktif' : 'Disembunyikan'}
                                  </button>
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDuplicateProduct(product)}
                                      className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg cursor-pointer"
                                      title="Duplikasi produk"
                                      aria-label={`Duplikasi ${product.name}`}
                                    >
                                      <Copy className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingProduct(product);
                                        setProductModalOpen(true);
                                      }}
                                      className="p-2 text-zinc-500 hover:text-brand hover:bg-brand-soft rounded-lg cursor-pointer"
                                      title="Edit produk"
                                      aria-label={`Edit ${product.name}`}
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => requestDeleteProduct(product)}
                                      className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                      title="Hapus produk"
                                      aria-label={`Hapus ${product.name}`}
                                    >
                                      <Trash2 className="w-4 h-4" />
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
                </div>
              )}

              {/* TAB: TESTIMONI */}
              {activeTab === 'testimoni' && (
                <div className="space-y-4">
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={testimonialQuery}
                      onChange={(e) => setTestimonialQuery(e.target.value)}
                      placeholder="Cari nama pembeli, produk, atau isi ulasan..."
                      className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                    />
                  </div>

                  {filteredTestimonials.length === 0 ? (
                    <div className="bg-white rounded-xl border border-black/[0.08] p-12 text-center text-sm text-zinc-500">
                      Belum ada testimoni yang sesuai.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredTestimonials.map((t) => (
                        <div key={t.id} className="bg-white rounded-xl border border-black/[0.08] p-5 flex flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-0.5 mb-1.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className="w-3.5 h-3.5"
                                    style={
                                      i < t.rating
                                        ? { fill: 'var(--brand)', color: 'var(--brand)' }
                                        : { color: '#E4E4E7' }
                                    }
                                  />
                                ))}
                              </div>
                              <div className="text-sm font-bold text-zinc-900">{t.customerName}</div>
                              <div className="text-xs text-zinc-500">
                                {t.customerRole || 'Pembeli'} · {t.productName || 'Produk Toko Oren'} ·{' '}
                                {formatDateId(t.date)}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTestimonial(t);
                                  setTestimonialModalOpen(true);
                                }}
                                className="p-2 text-zinc-500 hover:text-brand hover:bg-brand-soft rounded-lg cursor-pointer"
                                aria-label={`Edit testimoni ${t.customerName}`}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDeleteTestimonial(t)}
                                className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                aria-label={`Hapus testimoni ${t.customerName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-3 text-sm text-zinc-600 leading-relaxed flex-1">“{t.comment}”</p>
                          <div className="mt-3 pt-3 border-t border-black/[0.06] text-xs text-zinc-500">
                            {t.featured ? 'Tampil di Beranda & Halaman Testimoni' : 'Hanya di Halaman Testimoni'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: KATEGORI */}
              {activeTab === 'kategori' && (
                <div className="max-w-xl space-y-5">
                  <form onSubmit={handleAddCategory} className="flex gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Nama kategori baru..."
                      className="flex-1 px-3.5 py-2 text-sm bg-white border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast cursor-pointer whitespace-nowrap"
                    >
                      Tambah
                    </button>
                  </form>

                  <div className="bg-white rounded-xl border border-black/[0.08] divide-y divide-black/[0.06]">
                    {storeData.categories.map((cat, idx) => {
                      const count = storeData.products.filter((p) => p.category === cat).length;
                      const isEditing = editingCategory?.index === idx;
                      return (
                        <div key={`${cat}-${idx}`} className="px-4 py-3.5 flex items-center justify-between gap-3">
                          {isEditing ? (
                            <div className="flex-1 flex gap-2">
                              <input
                                type="text"
                                value={editingCategory.value}
                                onChange={(e) => setEditingCategory({ index: idx, value: e.target.value })}
                                className="flex-1 px-3 py-1.5 text-sm border border-brand rounded-md focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={handleRenameCategory}
                                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-brand text-brand-contrast cursor-pointer"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCategory(null)}
                                className="px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-100 text-zinc-700 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <>
                              <div>
                                <div className="text-sm font-semibold text-zinc-900">{cat}</div>
                                <div className="text-xs text-zinc-500 tabular-nums">{count} produk</div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingCategory({ index: idx, value: cat })}
                                  className="p-2 text-zinc-500 hover:text-brand hover:bg-brand-soft rounded-lg cursor-pointer"
                                  aria-label={`Ubah kategori ${cat}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestDeleteCategory(cat)}
                                  className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                  aria-label={`Hapus kategori ${cat}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB: GOOGLE SHEETS (APPS SCRIPT) */}
              {activeTab === 'sheets' && (
                <AdminSheetsPanel
                  status={storeData.sheetStatus}
                  onSaveConfig={handleSaveSheetConfig}
                  onTestConnection={handleTestSheetConnection}
                  onPushAll={handlePushToSheets}
                  onPullAll={handlePullFromSheets}
                  onNotify={onNotify}
                />
              )}

              {/* TAB: PENGATURAN */}
              {activeTab === 'pengaturan' && (
                <AdminSettingsPanel
                  settings={storeData.settings}
                  storeData={storeData}
                  saving={saving}
                  onSaveSettings={handleSaveSettings}
                  onChangePassword={handleChangePassword}
                  onImportJson={handleImportJson}
                  onRequestReset={requestResetStore}
                  onNotify={onNotify}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <AdminProductModal
        open={productModalOpen}
        product={editingProduct}
        categories={storeData.categories}
        saving={saving}
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
      />

      <AdminTestimonialModal
        open={testimonialModalOpen}
        testimonial={editingTestimonial}
        products={storeData.products}
        saving={saving}
        onClose={() => {
          setTestimonialModalOpen(false);
          setEditingTestimonial(null);
        }}
        onSave={handleSaveTestimonial}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        busy={confirmBusy}
        onConfirm={executeConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
