import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import {
  changeAdminPassword,
  cloneDefaultStore,
  createSessionToken,
  getAdminOverviewAsync,
  getAuthStatus,
  getPublicStoreAsync,
  getSheetConnectionStatus,
  loadLocalStore,
  pullAllFromSheets,
  pushAllToSheets,
  sanitizeProductInput,
  sanitizeSettingsUpdate,
  sanitizeTestimonialInput,
  saveStoreAsync,
  setupInitialAdmin,
  subscribeStoreEvents,
  testAppsScriptConnection,
  updateSheetsConfig,
  verifyAdminCredentials,
  verifySessionToken,
} from './storeService';
import type { StoreData } from '../src/types/store';

interface AuthedRequest extends Request {
  adminUsername?: string;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const verified = verifySessionToken(token);
  if (!verified.valid) {
    res.status(401).json({ error: 'Sesi admin tidak valid atau telah berakhir. Silakan login kembali.' });
    return;
  }
  req.adminUsername = verified.username;
  next();
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '6mb' }));

  const loginAttempts = new Map<string, { count: number; resetAt: number }>();

  // --- Public Endpoints ---

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/store', async (_req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      const data = await getPublicStoreAsync();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memuat data toko.' });
    }
  });

  app.get('/api/events', (req, res) => {
    // Vercel Serverless functions do not support indefinite SSE streams cleanly;
    // clients automatically fall back to lightweight polling + focus refresh.
    if (process.env.VERCEL) {
      res.status(204).end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const store = loadLocalStore();
    res.write(`data: ${JSON.stringify({ type: 'connected', updatedAt: store.updatedAt })}\n\n`);

    const unsubscribe = subscribeStoreEvents((event) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    });

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
    });
  });

  // --- Auth Endpoints ---

  app.get('/api/auth/status', (_req, res) => {
    res.json(getAuthStatus());
  });

  app.post('/api/auth/setup', (req, res) => {
    const { username, password } = (req.body || {}) as { username?: string; password?: string };
    const result = setupInitialAdmin(username || '', password || '');
    if (!result.ok || !result.username) {
      res.status(400).json({ error: result.error || 'Gagal menyiapkan akun admin.' });
      return;
    }
    const token = createSessionToken(result.username);
    res.status(201).json({ token, username: result.username });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.resetAt > now && attempt.count >= 10) {
      res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba lagi dalam beberapa menit.' });
      return;
    }

    const { username, password } = (req.body || {}) as { username?: string; password?: string };
    if (!verifyAdminCredentials(username || '', password || '')) {
      const nextCount = attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
      loginAttempts.set(ip, { count: nextCount, resetAt: now + 5 * 60 * 1000 });
      res.status(401).json({ error: 'Username atau password salah.' });
      return;
    }

    loginAttempts.delete(ip);
    const cleanUser = (username || '').trim();
    const token = createSessionToken(cleanUser);
    res.json({ token, username: cleanUser });
  });

  app.get('/api/auth/me', requireAdmin, (req: AuthedRequest, res) => {
    res.json({ username: req.adminUsername, status: getAuthStatus() });
  });

  app.post('/api/auth/change-password', requireAdmin, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword, newUsername } = (req.body || {}) as {
      currentPassword?: string;
      newPassword?: string;
      newUsername?: string;
    };
    const result = changeAdminPassword(currentPassword || '', newPassword || '', newUsername);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Gagal mengubah password.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Protected Admin Endpoints ---

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    try {
      res.json(await getAdminOverviewAsync());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memuat dasbor admin.' });
    }
  });

  // Google Apps Script Connection Routes
  app.put('/api/admin/sheets/config', requireAdmin, (req, res) => {
    const { url, secret } = (req.body || {}) as { url?: string; secret?: string };
    const result = updateSheetsConfig({ url, secret });
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Gagal menyimpan konfigurasi Apps Script.' });
      return;
    }
    res.json({ ok: true, sheetStatus: result.status });
  });

  app.post('/api/admin/sheets/test', requireAdmin, async (req, res) => {
    const { url, secret } = (req.body || {}) as { url?: string; secret?: string };
    const result = await testAppsScriptConnection(url, secret);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Gagal terhubung ke Google Apps Script.', sheetStatus: result.status });
      return;
    }
    res.json({ ok: true, sheetStatus: result.status });
  });

  app.post('/api/admin/sheets/push', requireAdmin, async (_req, res) => {
    try {
      const overview = await pushAllToSheets();
      res.json({ ok: true, overview });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengirim data ke Google Spreadsheet.' });
    }
  });

  app.post('/api/admin/sheets/pull', requireAdmin, async (_req, res) => {
    try {
      const overview = await pullAllFromSheets();
      res.json({ ok: true, overview });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal mengambil data dari Google Spreadsheet.' });
    }
  });

  // Products CRUD
  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const parsed = sanitizeProductInput((req.body || {}) as Record<string, unknown>);
      if (!parsed.ok || !parsed.product) {
        res.status(400).json({ error: parsed.error || 'Data produk tidak valid.' });
        return;
      }
      const categories = store.categories.includes(parsed.product.category)
        ? store.categories
        : [...store.categories, parsed.product.category];
      const nextStore = await saveStoreAsync(
        { ...store, products: [parsed.product, ...store.products], categories },
        'product_created',
        'replace_products'
      );
      res.status(201).json({ product: parsed.product, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan produk.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const existing = store.products.find((p) => p.id === req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }
      const parsed = sanitizeProductInput((req.body || {}) as Record<string, unknown>, existing);
      if (!parsed.ok || !parsed.product) {
        res.status(400).json({ error: parsed.error || 'Data produk tidak valid.' });
        return;
      }
      const categories = store.categories.includes(parsed.product.category)
        ? store.categories
        : [...store.categories, parsed.product.category];
      const nextProducts = store.products.map((p) => (p.id === existing.id ? parsed.product! : p));
      const nextStore = await saveStoreAsync(
        { ...store, products: nextProducts, categories },
        'product_updated',
        'replace_products'
      );
      res.json({ product: parsed.product, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui produk.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const exists = store.products.some((p) => p.id === req.params.id);
      if (!exists) {
        res.status(404).json({ error: 'Produk tidak ditemukan.' });
        return;
      }
      const nextProducts = store.products.filter((p) => p.id !== req.params.id);
      const nextStore = await saveStoreAsync(
        { ...store, products: nextProducts },
        'product_deleted',
        'replace_products'
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menghapus produk.' });
    }
  });

  app.post('/api/admin/products/bulk-import', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const incoming = (req.body as { products?: unknown[] })?.products;
      if (!Array.isArray(incoming) || incoming.length === 0) {
        res.status(400).json({ error: 'Daftar produk impor kosong atau tidak valid.' });
        return;
      }
      const nextProducts = [...store.products];
      const nextCategories = [...store.categories];
      let added = 0;
      let updated = 0;

      for (const rawItem of incoming.slice(0, 200)) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const obj = rawItem as Record<string, unknown>;
        const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
        const existingIdx = rawId ? nextProducts.findIndex((p) => p.id === rawId) : -1;
        const parsed = sanitizeProductInput(obj, existingIdx >= 0 ? nextProducts[existingIdx] : undefined);
        if (!parsed.ok || !parsed.product) continue;

        if (!nextCategories.includes(parsed.product.category)) {
          nextCategories.push(parsed.product.category);
        }

        if (existingIdx >= 0) {
          nextProducts[existingIdx] = parsed.product;
          updated++;
        } else {
          nextProducts.unshift(parsed.product);
          added++;
        }
      }

      const nextStore = await saveStoreAsync(
        { ...store, products: nextProducts, categories: nextCategories },
        'products_imported',
        'replace_products'
      );
      res.json({ ok: true, added, updated, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal mengimpor produk.' });
    }
  });

  // Testimonials CRUD
  app.post('/api/admin/testimonials', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const parsed = sanitizeTestimonialInput((req.body || {}) as Record<string, unknown>);
      if (!parsed.ok || !parsed.testimonial) {
        res.status(400).json({ error: parsed.error || 'Data testimoni tidak valid.' });
        return;
      }
      const nextStore = await saveStoreAsync(
        { ...store, testimonials: [parsed.testimonial, ...store.testimonials] },
        'testimonial_created',
        'replace_testimonials'
      );
      res.status(201).json({ testimonial: parsed.testimonial, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menambahkan testimoni.' });
    }
  });

  app.put('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const existing = store.testimonials.find((t) => t.id === req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Testimoni tidak ditemukan.' });
        return;
      }
      const parsed = sanitizeTestimonialInput((req.body || {}) as Record<string, unknown>, existing);
      if (!parsed.ok || !parsed.testimonial) {
        res.status(400).json({ error: parsed.error || 'Data testimoni tidak valid.' });
        return;
      }
      const nextTestimonials = store.testimonials.map((t) => (t.id === existing.id ? parsed.testimonial! : t));
      const nextStore = await saveStoreAsync(
        { ...store, testimonials: nextTestimonials },
        'testimonial_updated',
        'replace_testimonials'
      );
      res.json({ testimonial: parsed.testimonial, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui testimoni.' });
    }
  });

  app.delete('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const exists = store.testimonials.some((t) => t.id === req.params.id);
      if (!exists) {
        res.status(404).json({ error: 'Testimoni tidak ditemukan.' });
        return;
      }
      const nextTestimonials = store.testimonials.filter((t) => t.id !== req.params.id);
      const nextStore = await saveStoreAsync(
        { ...store, testimonials: nextTestimonials },
        'testimonial_deleted',
        'replace_testimonials'
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menghapus testimoni.' });
    }
  });

  // Categories
  app.put('/api/admin/categories', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const rawCats = (req.body as { categories?: unknown })?.categories;
      if (!Array.isArray(rawCats)) {
        res.status(400).json({ error: 'Daftar kategori tidak valid.' });
        return;
      }
      const cleanCats = Array.from(
        new Set(
          rawCats
            .filter((c): c is string => typeof c === 'string')
            .map((c) => c.trim().slice(0, 50))
            .filter(Boolean)
        )
      );
      const nextStore = await saveStoreAsync(
        { ...store, categories: cleanCats },
        'categories_updated',
        'replace_categories'
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui kategori.' });
    }
  });

  // Store Settings
  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const nextSettings = sanitizeSettingsUpdate((req.body || {}) as Record<string, unknown>, store.settings);
      const nextStore = await saveStoreAsync(
        { ...store, settings: nextSettings },
        'settings_updated',
        'replace_settings'
      );
      res.json({ settings: nextSettings, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.' });
    }
  });

  // Full Backup Import & Reset
  app.post('/api/admin/import', requireAdmin, async (req, res) => {
    try {
      const incoming = req.body as Partial<StoreData>;
      if (!incoming || !Array.isArray(incoming.products) || !incoming.settings) {
        res.status(400).json({ error: 'Format file cadangan JSON tidak valid.' });
        return;
      }
      const current = loadLocalStore();
      const cleanProducts = incoming.products
        .slice(0, 300)
        .map((p) => sanitizeProductInput(p as unknown as Record<string, unknown>))
        .filter((r) => r.ok && r.product)
        .map((r) => r.product!);

      const cleanTestimonials = Array.isArray(incoming.testimonials)
        ? incoming.testimonials
            .slice(0, 300)
            .map((t) => sanitizeTestimonialInput(t as unknown as Record<string, unknown>))
            .filter((r) => r.ok && r.testimonial)
            .map((r) => r.testimonial!)
        : current.testimonials;

      const cleanSettings = sanitizeSettingsUpdate(incoming.settings as unknown as Record<string, unknown>, current.settings);
      const cleanCategories = Array.isArray(incoming.categories)
        ? Array.from(new Set(incoming.categories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0).map((c) => c.trim())))
        : current.categories;

      const nextStore = await saveStoreAsync(
        {
          products: cleanProducts,
          testimonials: cleanTestimonials,
          categories: cleanCategories,
          settings: cleanSettings,
          updatedAt: new Date().toISOString(),
        },
        'store_imported',
        'sync_all'
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memulihkan cadangan.' });
    }
  });

  app.post('/api/admin/reset', requireAdmin, async (_req, res) => {
    try {
      const fresh = cloneDefaultStore();
      const nextStore = await saveStoreAsync(fresh, 'store_reset', 'sync_all');
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal mereset data toko.' });
    }
  });

  return app;
}
