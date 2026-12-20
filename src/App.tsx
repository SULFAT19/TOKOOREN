import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLogin } from './components/AdminLogin';
import { CartDrawer } from './components/CartDrawer';
import { CatalogPage } from './components/CatalogPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ProductModal } from './components/ProductModal';
import { StorefrontHome } from './components/StorefrontHome';
import { TestimonialsPage } from './components/TestimonialsPage';
import { ToastContainer, type ToastItem } from './components/Toast';
import { api } from './lib/api';
import { DEFAULT_STORE_DATA } from './lib/defaults';
import { getBrandPalette } from './lib/format';
import type {
  AdminOverviewData,
  CartItem,
  Product,
  PublicStoreData,
  StorePage,
} from './types/store';

const CART_STORAGE_KEY = 'toko_oren_cart_v1';

function readInitialCart(): Array<{ productId: string; quantity: number }> {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is { productId: string; quantity: number } =>
      Boolean(x && typeof x.productId === 'string' && Number.isFinite(x.quantity) && x.quantity > 0)
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<StorePage>('beranda');
  const [publicStore, setPublicStore] = useState<PublicStoreData>({
    products: DEFAULT_STORE_DATA.products,
    testimonials: DEFAULT_STORE_DATA.testimonials,
    categories: DEFAULT_STORE_DATA.categories,
    settings: DEFAULT_STORE_DATA.settings,
    updatedAt: DEFAULT_STORE_DATA.updatedAt,
    source: 'local',
  });
  const [loadingStore, setLoadingStore] = useState(true);

  // Admin overlay modal state (Bearer token kept strictly in React memory)
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string>('');
  const [adminStore, setAdminStore] = useState<AdminOverviewData | null>(null);

  // Cart state
  const [cartRefs, setCartRefs] = useState<Array<{ productId: string; quantity: number }>>(() => readInitialCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const palette = getBrandPalette(publicStore.settings.themeColor);
    const root = document.documentElement;
    root.style.setProperty('--brand', palette.brand);
    root.style.setProperty('--brand-hover', palette.hover);
    root.style.setProperty('--brand-soft', palette.soft);
    root.style.setProperty('--brand-border', palette.border);
    root.style.setProperty('--brand-contrast', palette.contrast);
    document.title = `${publicStore.settings.storeName || 'Toko Oren'} — Belanja Pilihan Berkualitas`;
  }, [publicStore.settings.themeColor, publicStore.settings.storeName]);

  const refreshPublicStore = useCallback(async () => {
    try {
      const data = await api.getPublicStore();
      setPublicStore(data);
    } catch {
      // Keep current view state on transient errors
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicStore();
  }, [refreshPublicStore]);

  // Realtime sync via SSE (local/Node) + focus + lightweight polling (Vercel & direct sheet edits)
  useEffect(() => {
    let source: EventSource | null = null;
    try {
      source = new EventSource('/api/events');
      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as { type?: string };
          if (payload.type && payload.type !== 'connected') {
            refreshPublicStore();
            if (adminToken) {
              api.getAdminOverview(adminToken).then(setAdminStore).catch(() => {});
            }
          }
        } catch {
          // Ignore malformed keepalive events
        }
      };
      source.onerror = () => {
        // On serverless hosts (Vercel) where SSE returns 204, stop reconnecting and rely on polling
        source?.close();
        source = null;
      };
    } catch {
      // Fallback polling below handles updates
    }

    const handleFocus = () => refreshPublicStore();
    window.addEventListener('focus', handleFocus);

    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshPublicStore();
      }
    }, 15000);

    return () => {
      source?.close();
      window.removeEventListener('focus', handleFocus);
      window.clearInterval(pollInterval);
    };
  }, [refreshPublicStore, adminToken]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartRefs));
    } catch {
      // Ignore storage quota issues
    }
  }, [cartRefs]);

  const cartItems: CartItem[] = cartRefs
    .map((ref) => {
      const product = publicStore.products.find((p) => p.id === ref.productId);
      if (!product) return null;
      return { product, quantity: Math.min(ref.quantity, Math.max(1, product.stock)) };
    })
    .filter((item): item is CartItem => item !== null);

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (product.stock <= 0) {
        notify('Maaf, stok produk ini sedang habis.', 'error');
        return;
      }
      setCartRefs((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((i) => (i.productId === product.id ? { ...i, quantity: nextQty } : i));
        }
        return [...prev, { productId: product.id, quantity: Math.min(product.stock, quantity) }];
      });
      notify(`${product.name} ditambahkan ke keranjang.`, 'success');
    },
    [notify]
  );

  const handleUpdateCartQty = useCallback((productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCartRefs((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCartRefs((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i)));
  }, []);

  const handleRemoveCartItem = useCallback((productId: string) => {
    setCartRefs((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartRefs([]);
    notify('Keranjang belanja dikosongkan.', 'info');
  }, [notify]);

  const handleOpenAdmin = useCallback(async () => {
    setAdminOpen(true);
    if (adminToken) {
      try {
        const overview = await api.getAdminOverview(adminToken);
        setAdminStore(overview);
      } catch {
        setAdminToken(null);
        setAdminStore(null);
      }
    }
  }, [adminToken]);

  const handleAdminAuthenticated = useCallback(
    async (token: string, username: string) => {
      setAdminToken(token);
      setAdminUsername(username);
      try {
        const fullStore = await api.getAdminOverview(token);
        setAdminStore(fullStore);
        notify(`Selamat datang, ${username}.`, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Gagal memuat data admin.', 'error');
      }
    },
    [notify]
  );

  const handleAdminStoreUpdate = useCallback((next: AdminOverviewData) => {
    setAdminStore(next);
    setPublicStore({
      products: next.products.filter((p) => p.active),
      testimonials: next.testimonials,
      categories: next.categories,
      settings: next.settings,
      updatedAt: next.updatedAt,
      source: next.sheetStatus.configured ? 'sheets' : 'local',
    });
  }, []);

  const handleAdminLogout = useCallback(() => {
    setAdminToken(null);
    setAdminUsername('');
    setAdminStore(null);
    setAdminOpen(false);
    notify('Anda telah keluar dari dasbor admin.', 'info');
  }, [notify]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#18181B]">
      <Header
        storeName={publicStore.settings.storeName}
        currentPage={currentPage}
        cartCount={totalCartCount}
        promoBannerEnabled={publicStore.settings.promoBannerEnabled}
        promoBannerText={publicStore.settings.promoBannerText}
        isAdminAuthed={Boolean(adminToken)}
        onNavigate={setCurrentPage}
        onOpenCart={() => setCartOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      />

      <main className="flex-1">
        {loadingStore ? (
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 space-y-10 animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="h-12 bg-zinc-200 rounded-xl w-5/6" />
                <div className="h-4 bg-zinc-200 rounded w-full" />
                <div className="h-4 bg-zinc-200 rounded w-3/4" />
                <div className="h-11 bg-zinc-200 rounded-lg w-40 mt-4" />
              </div>
              <div className="lg:col-span-7 aspect-[16/10] bg-zinc-200 rounded-2xl" />
            </div>
          </div>
        ) : (
          <>
            {currentPage === 'beranda' && (
              <StorefrontHome
                settings={publicStore.settings}
                products={publicStore.products}
                testimonials={publicStore.testimonials}
                onNavigate={setCurrentPage}
                onSelectProduct={setSelectedProduct}
                onAddToCart={(p) => handleAddToCart(p, 1)}
              />
            )}

            {currentPage === 'produk' && (
              <CatalogPage
                products={publicStore.products}
                categories={publicStore.categories}
                onSelectProduct={setSelectedProduct}
                onAddToCart={(p) => handleAddToCart(p, 1)}
              />
            )}

            {currentPage === 'testimoni' && (
              <TestimonialsPage
                storeName={publicStore.settings.storeName}
                testimonials={publicStore.testimonials}
              />
            )}
          </>
        )}
      </main>

      <Footer settings={publicStore.settings} onNavigate={setCurrentPage} />

      <ProductModal
        product={selectedProduct}
        settings={publicStore.settings}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        settings={publicStore.settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onNotify={notify}
      />

      {/* Admin Modal / Overlay triggered by small padlock icon at top-right */}
      {adminOpen &&
        (!adminToken || !adminStore ? (
          <AdminLogin
            storeName={publicStore.settings.storeName}
            onAuthenticated={handleAdminAuthenticated}
            onClose={() => setAdminOpen(false)}
          />
        ) : (
          <AdminDashboard
            token={adminToken}
            username={adminUsername}
            storeData={adminStore}
            onStoreUpdate={handleAdminStoreUpdate}
            onLogout={handleAdminLogout}
            onClose={() => setAdminOpen(false)}
            onNotify={notify}
          />
        ))}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
