// server/app.ts
import express from "express";

// server/storeService.ts
import crypto from "crypto";
import fs from "fs";
import path from "path";

// src/lib/defaults.ts
var DEFAULT_STORE_DATA = {
  updatedAt: "2026-12-19T10:00:00.000Z",
  categories: ["Gaya Hidup", "Audio & Teknologi", "Tas & Aksesoris", "Interior Rumah", "Perawatan Diri"],
  settings: {
    storeName: "Toko Oren",
    tagline: "Kurasi barang esensial harian dengan kualitas teruji dan layanan pesan cepat melalui WhatsApp.",
    themeColor: "#FF7B00",
    whatsappNumber: "6282311776535",
    whatsappGreeting: "Halo Admin Oren, saya ingin membeli",
    promoBannerEnabled: true,
    promoBannerText: "Gratis ongkir seluruh Pulau Jawa untuk pembelian minimal Rp 300.000 \xB7 Respon WhatsApp cepat setiap hari",
    heroTitle: "Barang esensial pilihan untuk keseharian yang lebih rapi.",
    heroSubtitle: "Setiap produk di Toko Oren dikurasi berdasarkan material, fungsi nyata, dan daya tahan jangka panjang. Pilih barang favorit Anda, lalu pesan otomatis melalui WhatsApp.",
    heroCtaText: "Jelajahi Produk",
    heroSecondaryCtaText: "Lihat Testimoni",
    heroImageUrl: "/src/assets/images/hero_toko_oren_1797748927711.jpg",
    aboutTitle: "Mengapa belanja di Toko Oren",
    aboutDescription: "Kami mengutamakan transparansi harga, stok yang selalu diperbarui, dan kemudahan pemesanan langsung bersama admin tanpa proses checkout yang rumit.",
    highlights: [
      {
        title: "Kualitas Terkurasi",
        description: "Semua produk melewati pemeriksaan fisik sebelum dikirim sehingga Anda menerima kondisi terbaik."
      },
      {
        title: "Checkout Langsung WhatsApp",
        description: "Daftar belanja dan total harga terhitung otomatis langsung ke WhatsApp resmi Admin Oren."
      },
      {
        title: "Pengiriman Aman & Cepat",
        description: "Dikemas rapi dengan pelindung ganda dan dikirim di hari kerja yang sama sebelum pukul 16.00."
      }
    ],
    address: "Jl. Kemang Raya No. 48, Jakarta Selatan",
    businessHours: "Senin \u2013 Sabtu, 09.00 \u2013 20.00 WIB",
    email: "halo@tokooren.id",
    instagramHandle: "@tokooren.id",
    copyrightText: "\xA9 2026 Toko Oren. Seluruh hak cipta dilindungi."
  },
  products: [
    {
      id: "prod-tumbler-oren",
      name: "Tumbler Oren Insulated 600ml",
      category: "Gaya Hidup",
      price: 189e3,
      compareAtPrice: 229e3,
      stock: 24,
      imageUrl: "/src/assets/images/product_tumbler_oren_1797748925801.jpg",
      description: "Tumbler stainless steel berdinding ganda berlapis cat matte tahan gores dalam warna oranye khas Toko Oren. Menjaga minuman tetap dingin hingga 24 jam atau panas hingga 12 jam. Dilengkapi tutup anti-bocor dan pegangan ergonomis untuk aktivitas kantor maupun perjalanan.",
      label: "Terlaris",
      featured: true,
      active: true,
      createdAt: "2026-12-01T08:00:00.000Z",
      updatedAt: "2026-12-18T10:00:00.000Z"
    },
    {
      id: "prod-headphone-studio",
      name: "Headphone Studio Nirkabel A1",
      category: "Audio & Teknologi",
      price: 549e3,
      compareAtPrice: 649e3,
      stock: 11,
      imageUrl: "/src/assets/images/product_headphones_studio_1797748929102.jpg",
      description: "Headphone over-ear nirkabel dengan kombinasi finishing cream matte dan rangka aluminium sikat. Menghadirkan suara seimbang untuk kerja fokus, rapat daring, maupun mendengarkan musik seharian dengan daya tahan baterai hingga 38 jam.",
      label: "Unggulan",
      featured: true,
      active: true,
      createdAt: "2026-12-02T08:00:00.000Z",
      updatedAt: "2026-12-18T10:00:00.000Z"
    },
    {
      id: "prod-tote-kanvas",
      name: "Tote Bag Kanvas Struktural",
      category: "Tas & Aksesoris",
      price: 275e3,
      stock: 18,
      imageUrl: "/src/assets/images/product_tote_canvas_1797748926483.jpg",
      description: "Tas tote kanvas tebal 16oz dengan tali kulit nabati dan paku keling kuningan. Ruang utama luas mampu menampung laptop hingga 15 inci, buku catatan, dan botol minum dengan tetap menjaga bentuk tas yang tegak dan rapi.",
      label: "Baru",
      featured: true,
      active: true,
      createdAt: "2026-12-03T08:00:00.000Z",
      updatedAt: "2026-12-18T10:00:00.000Z"
    },
    {
      id: "prod-lampu-meja",
      name: "Lampu Meja Arsitektur Brass",
      category: "Interior Rumah",
      price: 425e3,
      compareAtPrice: 48e4,
      stock: 8,
      imageUrl: "/src/assets/images/product_desk_lamp_1797748928296.jpg",
      description: "Lampu meja kerja berdesain Skandinavia dengan rangka baja matte charcoal dan engsel kuningan yang dapat diatur sudutnya secara presisi. Memancarkan cahaya hangat lembut yang nyaman di mata untuk membaca maupun bekerja malam.",
      label: "Stok Terbatas",
      featured: true,
      active: true,
      createdAt: "2026-12-04T08:00:00.000Z",
      updatedAt: "2026-12-18T10:00:00.000Z"
    },
    {
      id: "prod-serum-amber",
      name: "Serum Botani Amber 30ml",
      category: "Perawatan Diri",
      price: 165e3,
      stock: 30,
      imageUrl: "/src/assets/images/product_serum_amber_1797748928473.jpg",
      description: "Serum wajah dengan kandungan ekstrak botani alami dan niacinamide 5% dalam kemasan botol kaca amber pelindung sinar UV. Tekstur ringan, cepat meresap, membantu menjaga kelembapan dan kecerahan alami kulit harian.",
      featured: true,
      active: true,
      createdAt: "2026-12-05T08:00:00.000Z",
      updatedAt: "2026-12-18T10:00:00.000Z"
    },
    {
      id: "prod-paket-kerja",
      name: "Paket Esensial Kerja Harian",
      category: "Gaya Hidup",
      price: 699e3,
      compareAtPrice: 738e3,
      stock: 6,
      imageUrl: "/src/assets/images/hero_toko_oren_1797748927711.jpg",
      description: "Bundling hemat berisi Tumbler Oren Insulated 600ml dan Headphone Studio Nirkabel A1. Solusi praktis untuk menemani produktivitas harian Anda di kantor, kafe, atau ruang kerja rumah dengan harga lebih hemat.",
      label: "Hemat Bundling",
      featured: true,
      active: true,
      createdAt: "2026-12-06T08:00:00.000Z",
      updatedAt: "2026-12-18T10:00:00.000Z"
    }
  ],
  testimonials: [
    {
      id: "testi-1",
      customerName: "Raka Pratama",
      customerRole: "Arsitek, Bandung",
      rating: 5,
      comment: "Lampu meja brass-nya benar-benar kokoh dan finishing-nya rapi sekali. Pencahayaan hangatnya pas untuk lembur desain. Pesan lewat WhatsApp langsung dibalas admin dalam hitungan menit.",
      productName: "Lampu Meja Arsitektur Brass",
      date: "2026-12-14",
      featured: true,
      createdAt: "2026-12-14T11:00:00.000Z"
    },
    {
      id: "testi-2",
      customerName: "Dina Larasati",
      customerRole: "Desainer Grafis, Jakarta",
      rating: 5,
      comment: "Tumbler oren-nya jadi barang wajib setiap hari ke studio. Es batu dari pagi masih utuh sampai sore, dan warna matte-nya tidak mudah baret walaupun sering masuk tas.",
      productName: "Tumbler Oren Insulated 600ml",
      date: "2026-12-11",
      featured: true,
      createdAt: "2026-12-11T09:30:00.000Z"
    },
    {
      id: "testi-3",
      customerName: "Hendra Wijaya",
      customerRole: "Product Manager, Surabaya",
      rating: 5,
      comment: "Sudah beli Headphone Studio dan Tote Bag sekaligus. Format keranjang otomatis ke WhatsApp sangat praktis, total langsung jelas tanpa harus tanya harga satu per satu.",
      productName: "Headphone Studio Nirkabel A1",
      date: "2026-12-08",
      featured: true,
      createdAt: "2026-12-08T15:20:00.000Z"
    },
    {
      id: "testi-4",
      customerName: "Nadia Safitri",
      customerRole: "Content Creator, Yogyakarta",
      rating: 5,
      comment: "Tote bag kanvasnya tebal banget dan jahitan tali kulitnya kuat. Laptop 14 inci plus kamera mirrorless muat rapi tanpa terlihat melebar. Pasti repeat order di Toko Oren.",
      productName: "Tote Bag Kanvas Struktural",
      date: "2026-12-05",
      featured: false,
      createdAt: "2026-12-05T13:10:00.000Z"
    },
    {
      id: "testi-5",
      customerName: "Fajar Nugroho",
      customerRole: "Karyawan Swasta, Semarang",
      rating: 4,
      comment: "Packaging aman dengan bubble wrap berlapis dan pengiriman cepat sampai. Produk sesuai foto 100%, tidak mengecewakan.",
      productName: "Paket Esensial Kerja Harian",
      date: "2026-12-02",
      featured: false,
      createdAt: "2026-12-02T16:40:00.000Z"
    },
    {
      id: "testi-6",
      customerName: "Siti Rahma",
      customerRole: "Dokter Umum, Tangerang",
      rating: 5,
      comment: "Serum botani amber-nya ringan dan tidak lengket saat dipakai sebelum jaga pagi. Setelah dua minggu kulit terasa jauh lebih lembap.",
      productName: "Serum Botani Amber 30ml",
      date: "2026-11-28",
      featured: false,
      createdAt: "2026-11-28T08:45:00.000Z"
    }
  ]
};

// src/lib/format.ts
function sanitizePhone(raw) {
  const digits = (raw || "").replace(/[^\d]/g, "");
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1);
  }
  return digits || "6282311776535";
}
function sanitizeImageUrl(url) {
  const trimmed = (url || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/src/") || trimmed.startsWith("/assets/") || trimmed.startsWith("./")) {
    return trimmed;
  }
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return "";
  }
  return "";
}
function isValidHexColor(hex) {
  return /^#[0-9A-Fa-f]{6}$/.test((hex || "").trim());
}

// server/storeService.ts
var IS_VERCEL = Boolean(process.env.VERCEL);
var DATA_DIR = IS_VERCEL ? path.join("/tmp", "toko-oren-data") : path.resolve(process.cwd(), "data");
var STORE_FILE = path.join(DATA_DIR, "store.json");
var AUTH_FILE = path.join(DATA_DIR, "auth.json");
var SHEETS_FILE = path.join(DATA_DIR, "sheets-config.json");
var SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 24;
var SHEET_CACHE_TTL_MS = 4e3;
var memoryStore = null;
var memoryAuth = null;
var memorySheetsConfig = null;
var lastSheetFetchAt = 0;
var sseListeners = /* @__PURE__ */ new Set();
function subscribeStoreEvents(listener) {
  sseListeners.add(listener);
  return () => {
    sseListeners.delete(listener);
  };
}
function broadcastUpdate(type, updatedAt) {
  const payload = { type, updatedAt };
  for (const listener of sseListeners) {
    try {
      listener(payload);
    } catch {
      sseListeners.delete(listener);
    }
  }
}
function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}
function cloneDefaultStore() {
  return JSON.parse(JSON.stringify(DEFAULT_STORE_DATA));
}
function atomicWriteJson(filePath, data) {
  if (!ensureDataDir()) return;
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}
function isValidAppsScriptUrl(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "script.google.com" || host === "script.googleusercontent.com";
  } catch {
    return false;
  }
}
var DEFAULT_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx8ugMGipqIyiiOa_ko4Axxvg6nCsY6Aepq6iwDdvrLw6rh-Jt2kDXimJLcMP9-2jNd/exec";
function loadSheetsConfig() {
  const envUrl = (process.env.APPS_SCRIPT_URL || "").trim();
  const envSecret = (process.env.APPS_SCRIPT_SECRET || "").trim();
  if (envUrl && isValidAppsScriptUrl(envUrl)) {
    return {
      url: envUrl,
      secret: envSecret,
      lastSyncedAt: memorySheetsConfig?.lastSyncedAt,
      lastError: memorySheetsConfig?.lastError,
      spreadsheetName: memorySheetsConfig?.spreadsheetName,
      spreadsheetUrl: memorySheetsConfig?.spreadsheetUrl
    };
  }
  if (memorySheetsConfig) return memorySheetsConfig;
  if (ensureDataDir() && fs.existsSync(SHEETS_FILE)) {
    try {
      const raw = fs.readFileSync(SHEETS_FILE, "utf8");
      const parsed = JSON.parse(raw);
      const cfg = {
        url: typeof parsed.url === "string" && isValidAppsScriptUrl(parsed.url) ? parsed.url.trim() : DEFAULT_APPS_SCRIPT_URL,
        secret: typeof parsed.secret === "string" ? parsed.secret.trim() : "",
        lastSyncedAt: parsed.lastSyncedAt,
        lastError: parsed.lastError,
        spreadsheetName: parsed.spreadsheetName,
        spreadsheetUrl: parsed.spreadsheetUrl
      };
      memorySheetsConfig = cfg;
      return cfg;
    } catch {
    }
  }
  const defaultCfg = { url: DEFAULT_APPS_SCRIPT_URL, secret: "" };
  memorySheetsConfig = defaultCfg;
  return defaultCfg;
}
function persistSheetsConfig(cfg) {
  memorySheetsConfig = cfg;
  const envUrl = (process.env.APPS_SCRIPT_URL || "").trim();
  if (envUrl && isValidAppsScriptUrl(envUrl)) return;
  try {
    atomicWriteJson(SHEETS_FILE, cfg);
  } catch {
  }
}
function getSheetConnectionStatus() {
  const envUrl = (process.env.APPS_SCRIPT_URL || "").trim();
  const envManaged = Boolean(envUrl && isValidAppsScriptUrl(envUrl));
  const cfg = loadSheetsConfig();
  return {
    configured: Boolean(cfg.url && isValidAppsScriptUrl(cfg.url)),
    envManaged,
    url: cfg.url,
    hasSecret: Boolean(cfg.secret),
    lastSyncedAt: cfg.lastSyncedAt,
    lastError: cfg.lastError,
    spreadsheetName: cfg.spreadsheetName,
    spreadsheetUrl: cfg.spreadsheetUrl
  };
}
function updateSheetsConfig(input) {
  const envUrl = (process.env.APPS_SCRIPT_URL || "").trim();
  if (envUrl && isValidAppsScriptUrl(envUrl)) {
    return { ok: false, error: "URL Apps Script dikunci melalui environment variable APPS_SCRIPT_URL." };
  }
  const nextUrl = (input.url ?? "").trim();
  if (nextUrl && !isValidAppsScriptUrl(nextUrl)) {
    return {
      ok: false,
      error: "URL tidak valid. Pastikan menggunakan URL HTTPS Web App dari script.google.com (berakhiran /exec)."
    };
  }
  const current = loadSheetsConfig();
  const nextCfg = {
    url: nextUrl,
    secret: typeof input.secret === "string" ? input.secret.trim() : current.secret,
    lastSyncedAt: nextUrl === current.url ? current.lastSyncedAt : void 0,
    lastError: void 0,
    spreadsheetName: nextUrl === current.url ? current.spreadsheetName : void 0,
    spreadsheetUrl: nextUrl === current.url ? current.spreadsheetUrl : void 0
  };
  persistSheetsConfig(nextCfg);
  lastSheetFetchAt = 0;
  return { ok: true, status: getSheetConnectionStatus() };
}
function normalizeRemoteStore(remote, fallback) {
  const products = Array.isArray(remote.products) ? remote.products.map((p) => sanitizeProductInput(p || {})).filter((r) => r.ok && r.product).map((r) => r.product) : fallback.products;
  const testimonials = Array.isArray(remote.testimonials) ? remote.testimonials.map((t) => sanitizeTestimonialInput(t || {})).filter((r) => r.ok && r.testimonial).map((r) => r.testimonial) : fallback.testimonials;
  const categories = Array.isArray(remote.categories) && remote.categories.length > 0 ? Array.from(new Set(remote.categories.map((c) => String(c || "").trim()).filter(Boolean))) : fallback.categories;
  const settings = remote.settings && typeof remote.settings === "object" ? sanitizeSettingsUpdate(remote.settings, fallback.settings) : fallback.settings;
  return {
    products,
    testimonials,
    categories,
    settings,
    updatedAt: typeof remote.updatedAt === "string" ? remote.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function fetchAppsScriptGet(url) {
  const res = await fetch(url, {
    method: "GET",
    redirect: "follow",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12e3)
  });
  if (!res.ok) {
    throw new Error(`Google Apps Script merespons HTTP ${res.status}`);
  }
  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Respons bukan JSON valid. Pastikan Deployment diatur "Siapa saja (Anyone)".');
  }
  if (parsed.ok === false) {
    throw new Error(typeof parsed.error === "string" ? parsed.error : "Gagal membaca spreadsheet.");
  }
  return parsed;
}
async function postAppsScript(url, secret, action, payload = {}) {
  const res = await fetch(url, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, secret, payload }),
    signal: AbortSignal.timeout(15e3)
  });
  if (!res.ok) {
    throw new Error(`Google Apps Script merespons HTTP ${res.status}`);
  }
  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Respons Apps Script bukan JSON valid. Pastikan Deployment Web App sudah benar.");
  }
  if (parsed.ok === false) {
    throw new Error(typeof parsed.error === "string" ? parsed.error : "Aksi ke Google Spreadsheet gagal.");
  }
  return parsed;
}
async function testAppsScriptConnection(overrideUrl, overrideSecret) {
  const current = loadSheetsConfig();
  const targetUrl = (overrideUrl !== void 0 ? overrideUrl : current.url).trim();
  const targetSecret = overrideSecret !== void 0 ? overrideSecret.trim() : current.secret;
  if (!isValidAppsScriptUrl(targetUrl)) {
    return {
      ok: false,
      error: "URL Apps Script harus HTTPS dari script.google.com."
    };
  }
  try {
    const res = await postAppsScript(targetUrl, targetSecret, "ping");
    const nextCfg = {
      url: targetUrl,
      secret: targetSecret,
      lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
      lastError: void 0,
      spreadsheetName: typeof res.spreadsheetName === "string" ? res.spreadsheetName : void 0,
      spreadsheetUrl: typeof res.spreadsheetUrl === "string" ? res.spreadsheetUrl : void 0
    };
    persistSheetsConfig(nextCfg);
    lastSheetFetchAt = 0;
    return { ok: true, status: getSheetConnectionStatus() };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menghubungi Google Apps Script.";
    persistSheetsConfig({ ...current, lastError: msg });
    return { ok: false, error: msg, status: getSheetConnectionStatus() };
  }
}
function loadLocalStore() {
  if (ensureDataDir() && fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products) && parsed.settings) {
        const merged = {
          products: parsed.products,
          testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : [],
          categories: Array.isArray(parsed.categories) ? parsed.categories : [...DEFAULT_STORE_DATA.categories],
          settings: { ...DEFAULT_STORE_DATA.settings, ...parsed.settings },
          updatedAt: parsed.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
        };
        memoryStore = merged;
        return merged;
      }
    } catch {
    }
  }
  if (memoryStore) return memoryStore;
  const fresh = cloneDefaultStore();
  memoryStore = fresh;
  try {
    atomicWriteJson(STORE_FILE, fresh);
  } catch {
  }
  return fresh;
}
function saveLocalStore(data) {
  const next = {
    ...data,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  memoryStore = next;
  try {
    atomicWriteJson(STORE_FILE, next);
  } catch {
  }
  return next;
}
async function loadStoreAsync(forceRefresh = false) {
  const cfg = loadSheetsConfig();
  const local = loadLocalStore();
  if (!cfg.url || !isValidAppsScriptUrl(cfg.url)) {
    return { store: local, source: "local" };
  }
  const now = Date.now();
  if (!forceRefresh && memoryStore && now - lastSheetFetchAt < SHEET_CACHE_TTL_MS) {
    return { store: memoryStore, source: "sheets" };
  }
  try {
    const remote = await fetchAppsScriptGet(cfg.url);
    const hasData = Array.isArray(remote.products) && remote.products.length > 0 || Array.isArray(remote.testimonials) && remote.testimonials.length > 0 || remote.settings && typeof remote.settings === "object" && Object.keys(remote.settings).length > 0;
    if (hasData) {
      const normalized = normalizeRemoteStore(remote, local);
      saveLocalStore(normalized);
      lastSheetFetchAt = now;
      persistSheetsConfig({ ...cfg, lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(), lastError: void 0 });
      return { store: normalized, source: "sheets" };
    }
    lastSheetFetchAt = now;
    return { store: local, source: "sheets" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal mengambil data dari Google Spreadsheet.";
    persistSheetsConfig({ ...cfg, lastError: msg });
    return { store: local, source: "local" };
  }
}
async function saveStoreAsync(data, eventType = "store_updated", syncAction = "sync_all") {
  const next = saveLocalStore(data);
  const cfg = loadSheetsConfig();
  if (cfg.url && isValidAppsScriptUrl(cfg.url)) {
    try {
      const payload = syncAction === "replace_products" ? { products: next.products, categories: next.categories } : syncAction === "replace_testimonials" ? { testimonials: next.testimonials } : syncAction === "replace_categories" ? { categories: next.categories } : syncAction === "replace_settings" ? { settings: next.settings } : {
        products: next.products,
        testimonials: next.testimonials,
        categories: next.categories,
        settings: next.settings
      };
      await postAppsScript(cfg.url, cfg.secret, syncAction, payload);
      lastSheetFetchAt = Date.now();
      persistSheetsConfig({ ...cfg, lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(), lastError: void 0 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menyinkronkan ke Google Spreadsheet.";
      persistSheetsConfig({ ...cfg, lastError: msg });
      throw new Error(`Perubahan disimpan lokal, namun gagal sinkron ke Google Spreadsheet: ${msg}`);
    }
  }
  broadcastUpdate(eventType, next.updatedAt);
  return next;
}
async function getPublicStoreAsync() {
  const { store, source } = await loadStoreAsync();
  return {
    products: store.products.filter((p) => p.active),
    testimonials: store.testimonials,
    categories: store.categories,
    settings: store.settings,
    updatedAt: store.updatedAt,
    source
  };
}
async function getAdminOverviewAsync() {
  const { store } = await loadStoreAsync(true);
  return {
    ...store,
    sheetStatus: getSheetConnectionStatus()
  };
}
async function pushAllToSheets() {
  const cfg = loadSheetsConfig();
  if (!cfg.url || !isValidAppsScriptUrl(cfg.url)) {
    throw new Error("URL Google Apps Script belum diatur.");
  }
  const local = loadLocalStore();
  await postAppsScript(cfg.url, cfg.secret, "sync_all", {
    products: local.products,
    testimonials: local.testimonials,
    categories: local.categories,
    settings: local.settings
  });
  lastSheetFetchAt = Date.now();
  persistSheetsConfig({ ...cfg, lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(), lastError: void 0 });
  broadcastUpdate("sheets_pushed", local.updatedAt);
  return { ...local, sheetStatus: getSheetConnectionStatus() };
}
async function pullAllFromSheets() {
  const cfg = loadSheetsConfig();
  if (!cfg.url || !isValidAppsScriptUrl(cfg.url)) {
    throw new Error("URL Google Apps Script belum diatur.");
  }
  const remote = await fetchAppsScriptGet(cfg.url);
  const local = loadLocalStore();
  const normalized = normalizeRemoteStore(remote, local);
  saveLocalStore(normalized);
  lastSheetFetchAt = Date.now();
  persistSheetsConfig({ ...cfg, lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(), lastError: void 0 });
  broadcastUpdate("sheets_pulled", normalized.updatedAt);
  return { ...normalized, sheetStatus: getSheetConnectionStatus() };
}
function getEnvAdminUsername() {
  return (process.env.ADMIN_USERNAME || "adminoren").trim();
}
function getEnvAdminPassword() {
  return (process.env.ADMIN_PASSWORD || "").trim();
}
function loadAuthRecord() {
  if (memoryAuth) return memoryAuth;
  if (ensureDataDir() && fs.existsSync(AUTH_FILE)) {
    try {
      const raw = fs.readFileSync(AUTH_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username && parsed.salt && parsed.passwordHash) {
        memoryAuth = parsed;
        return parsed;
      }
    } catch {
      return null;
    }
  }
  return null;
}
function saveAuthRecord(record) {
  memoryAuth = record;
  try {
    atomicWriteJson(AUTH_FILE, record);
  } catch {
  }
}
function hashPassword(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash: derived };
}
function safeStringEqual(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
function getAuthStatus() {
  const envConfigured = getEnvAdminPassword().length > 0;
  const saved = loadAuthRecord();
  return {
    initialized: envConfigured || Boolean(saved),
    envConfigured,
    defaultUsername: envConfigured ? getEnvAdminUsername() : saved?.username || getEnvAdminUsername()
  };
}
function setupInitialAdmin(usernameInput, passwordInput) {
  if (getEnvAdminPassword().length > 0) {
    return { ok: false, error: "Kredensial admin sudah dikunci melalui environment variable server." };
  }
  if (loadAuthRecord()) {
    return { ok: false, error: "Akun admin sudah diaktifkan sebelumnya. Silakan login." };
  }
  const username = (usernameInput || "").trim();
  const password = passwordInput || "";
  if (username.length < 3 || username.length > 40) {
    return { ok: false, error: "Username harus terdiri dari 3 hingga 40 karakter." };
  }
  if (password.length < 4 || password.length > 100) {
    return { ok: false, error: "Password minimal 4 karakter." };
  }
  const { salt, hash } = hashPassword(password);
  saveAuthRecord({
    username,
    salt,
    passwordHash: hash,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  return { ok: true, username };
}
function verifyAdminCredentials(usernameInput, passwordInput) {
  const username = (usernameInput || "").trim();
  const password = passwordInput || "";
  const envPassword = getEnvAdminPassword();
  if (envPassword.length > 0) {
    const envUser = getEnvAdminUsername();
    return safeStringEqual(username.toLowerCase(), envUser.toLowerCase()) && safeStringEqual(password, envPassword);
  }
  const saved = loadAuthRecord();
  if (!saved) return false;
  const { hash } = hashPassword(password, saved.salt);
  return safeStringEqual(username.toLowerCase(), saved.username.toLowerCase()) && safeStringEqual(hash, saved.passwordHash);
}
function changeAdminPassword(currentPassword, newPassword, newUsername) {
  if (getEnvAdminPassword().length > 0) {
    return {
      ok: false,
      error: "Password dikelola melalui environment variable ADMIN_PASSWORD di server / Vercel."
    };
  }
  const saved = loadAuthRecord();
  if (!saved) return { ok: false, error: "Akun admin belum diaktifkan." };
  if (!verifyAdminCredentials(saved.username, currentPassword)) {
    return { ok: false, error: "Password lama tidak sesuai." };
  }
  if ((newPassword || "").length < 4) {
    return { ok: false, error: "Password baru minimal 4 karakter." };
  }
  const username = (newUsername || saved.username).trim();
  if (username.length < 3 || username.length > 40) {
    return { ok: false, error: "Username harus 3 hingga 40 karakter." };
  }
  const { salt, hash } = hashPassword(newPassword);
  saveAuthRecord({
    username,
    salt,
    passwordHash: hash,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  return { ok: true };
}
function createSessionToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: "admin",
      exp: Date.now() + TOKEN_TTL_MS,
      jti: crypto.randomBytes(8).toString("hex")
    }),
    "utf8"
  ).toString("base64url");
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}
function verifySessionToken(token) {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payload, signature] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  if (!safeStringEqual(signature, expectedSig)) return { valid: false };
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (decoded.role !== "admin" || !decoded.exp || decoded.exp < Date.now()) {
      return { valid: false };
    }
    return { valid: true, username: decoded.sub };
  } catch {
    return { valid: false };
  }
}
function sanitizeProductInput(raw, existing) {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const category = typeof raw.category === "string" ? raw.category.trim() : "Umum";
  const price = Number(raw.price);
  const compareAtRaw = raw.compareAtPrice === "" || raw.compareAtPrice === void 0 || raw.compareAtPrice === null ? void 0 : Number(raw.compareAtPrice);
  const stock = Number(raw.stock);
  const description = typeof raw.description === "string" ? raw.description.trim() : "";
  const label = typeof raw.label === "string" ? raw.label.trim().slice(0, 32) : void 0;
  const imageUrlRaw = typeof raw.imageUrl === "string" ? raw.imageUrl.trim() : "";
  const safeUrl = sanitizeImageUrl(imageUrlRaw);
  if (!name || name.length > 140) {
    return { ok: false, error: "Nama produk wajib diisi (maks. 140 karakter)." };
  }
  if (!Number.isFinite(price) || price < 0 || price > 1e9) {
    return { ok: false, error: "Harga produk tidak valid." };
  }
  if (compareAtRaw !== void 0 && (!Number.isFinite(compareAtRaw) || compareAtRaw < 0 || compareAtRaw > 1e9)) {
    return { ok: false, error: "Harga coret tidak valid." };
  }
  if (!Number.isFinite(stock) || stock < 0 || stock > 1e6) {
    return { ok: false, error: "Stok produk tidak valid." };
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const product = {
    id: existing?.id || (typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 60) : `prod-${crypto.randomBytes(5).toString("hex")}`),
    name,
    category: category || "Umum",
    price: Math.round(price),
    compareAtPrice: compareAtRaw && compareAtRaw > 0 ? Math.round(compareAtRaw) : void 0,
    stock: Math.round(stock),
    imageUrl: safeUrl,
    description: description.slice(0, 2e3),
    label: label || void 0,
    featured: typeof raw.featured === "boolean" ? raw.featured : existing?.featured ?? false,
    active: typeof raw.active === "boolean" ? raw.active : existing?.active ?? true,
    createdAt: existing?.createdAt || (typeof raw.createdAt === "string" && raw.createdAt ? raw.createdAt : now),
    updatedAt: now
  };
  return { ok: true, product };
}
function sanitizeTestimonialInput(raw, existing) {
  const customerName = typeof raw.customerName === "string" ? raw.customerName.trim() : "";
  const customerRole = typeof raw.customerRole === "string" ? raw.customerRole.trim() : "";
  const comment = typeof raw.comment === "string" ? raw.comment.trim() : "";
  const productName = typeof raw.productName === "string" ? raw.productName.trim() : "";
  const date = typeof raw.date === "string" && raw.date.trim() ? raw.date.trim() : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const ratingNum = Number(raw.rating);
  if (!customerName || customerName.length > 100) {
    return { ok: false, error: "Nama pembeli wajib diisi (maks. 100 karakter)." };
  }
  if (!comment || comment.length > 1200) {
    return { ok: false, error: "Isi testimoni wajib diisi (maks. 1200 karakter)." };
  }
  if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return { ok: false, error: "Rating harus antara 1 sampai 5." };
  }
  const testimonial = {
    id: existing?.id || (typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 60) : `testi-${crypto.randomBytes(5).toString("hex")}`),
    customerName,
    customerRole: customerRole.slice(0, 100),
    rating: Math.round(ratingNum),
    comment,
    productName: productName.slice(0, 140),
    date: date.slice(0, 20),
    featured: typeof raw.featured === "boolean" ? raw.featured : existing?.featured ?? false,
    createdAt: existing?.createdAt || (typeof raw.createdAt === "string" && raw.createdAt ? raw.createdAt : (/* @__PURE__ */ new Date()).toISOString())
  };
  return { ok: true, testimonial };
}
function sanitizeSettingsUpdate(raw, current) {
  const next = { ...current };
  const assignStr = (key, maxLen) => {
    if (typeof raw[key] === "string") {
      next[key] = raw[key].trim().slice(0, maxLen);
    }
  };
  assignStr("storeName", 60);
  assignStr("tagline", 300);
  assignStr("whatsappGreeting", 180);
  assignStr("promoBannerText", 240);
  assignStr("heroTitle", 160);
  assignStr("heroSubtitle", 400);
  assignStr("heroCtaText", 40);
  assignStr("heroSecondaryCtaText", 40);
  assignStr("aboutTitle", 120);
  assignStr("aboutDescription", 400);
  assignStr("address", 200);
  assignStr("businessHours", 120);
  assignStr("email", 120);
  assignStr("instagramHandle", 60);
  assignStr("copyrightText", 160);
  if (typeof raw.themeColor === "string" && isValidHexColor(raw.themeColor)) {
    next.themeColor = raw.themeColor.trim().toUpperCase();
  }
  if (typeof raw.whatsappNumber === "string") {
    next.whatsappNumber = sanitizePhone(raw.whatsappNumber);
  }
  if (typeof raw.promoBannerEnabled === "boolean") {
    next.promoBannerEnabled = raw.promoBannerEnabled;
  }
  if (typeof raw.heroImageUrl === "string") {
    const safeHero = sanitizeImageUrl(raw.heroImageUrl);
    if (safeHero) next.heroImageUrl = safeHero;
  }
  if (Array.isArray(raw.highlights)) {
    next.highlights = raw.highlights.slice(0, 6).filter((h) => Boolean(h && typeof h === "object")).map((h) => ({
      title: typeof h.title === "string" ? h.title.trim().slice(0, 80) : "",
      description: typeof h.description === "string" ? h.description.trim().slice(0, 220) : ""
    })).filter((h) => h.title.length > 0);
  }
  return next;
}

// server/app.ts
function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const verified = verifySessionToken(token);
  if (!verified.valid) {
    res.status(401).json({ error: "Sesi admin tidak valid atau telah berakhir. Silakan login kembali." });
    return;
  }
  req.adminUsername = verified.username;
  next();
}
function createApiApp() {
  const app2 = express();
  app2.disable("x-powered-by");
  app2.set("trust proxy", 1);
  app2.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app2.use(express.json({ limit: "6mb" }));
  const loginAttempts = /* @__PURE__ */ new Map();
  app2.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app2.get("/api/store", async (_req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store, max-age=0");
      const data = await getPublicStoreAsync();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal memuat data toko." });
    }
  });
  app2.get("/api/events", (req, res) => {
    if (process.env.VERCEL) {
      res.status(204).end();
      return;
    }
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    const store = loadLocalStore();
    res.write(`data: ${JSON.stringify({ type: "connected", updatedAt: store.updatedAt })}

`);
    const unsubscribe = subscribeStoreEvents((event) => {
      res.write(`data: ${JSON.stringify(event)}

`);
    });
    const keepAlive = setInterval(() => {
      res.write(": ping\n\n");
    }, 25e3);
    req.on("close", () => {
      clearInterval(keepAlive);
      unsubscribe();
    });
  });
  app2.get("/api/auth/status", (_req, res) => {
    res.json(getAuthStatus());
  });
  app2.post("/api/auth/setup", (req, res) => {
    const { username, password } = req.body || {};
    const result = setupInitialAdmin(username || "", password || "");
    if (!result.ok || !result.username) {
      res.status(400).json({ error: result.error || "Gagal menyiapkan akun admin." });
      return;
    }
    const token = createSessionToken(result.username);
    res.status(201).json({ token, username: result.username });
  });
  app2.post("/api/auth/login", (req, res) => {
    const ip = req.ip || "unknown";
    const now = Date.now();
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.resetAt > now && attempt.count >= 10) {
      res.status(429).json({ error: "Terlalu banyak percobaan login. Coba lagi dalam beberapa menit." });
      return;
    }
    const { username, password } = req.body || {};
    if (!verifyAdminCredentials(username || "", password || "")) {
      const nextCount = attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
      loginAttempts.set(ip, { count: nextCount, resetAt: now + 5 * 60 * 1e3 });
      res.status(401).json({ error: "Username atau password salah." });
      return;
    }
    loginAttempts.delete(ip);
    const cleanUser = (username || "").trim();
    const token = createSessionToken(cleanUser);
    res.json({ token, username: cleanUser });
  });
  app2.get("/api/auth/me", requireAdmin, (req, res) => {
    res.json({ username: req.adminUsername, status: getAuthStatus() });
  });
  app2.post("/api/auth/change-password", requireAdmin, (req, res) => {
    const { currentPassword, newPassword, newUsername } = req.body || {};
    const result = changeAdminPassword(currentPassword || "", newPassword || "", newUsername);
    if (!result.ok) {
      res.status(400).json({ error: result.error || "Gagal mengubah password." });
      return;
    }
    res.json({ ok: true });
  });
  app2.get("/api/admin/overview", requireAdmin, async (_req, res) => {
    try {
      res.json(await getAdminOverviewAsync());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal memuat dasbor admin." });
    }
  });
  app2.put("/api/admin/sheets/config", requireAdmin, (req, res) => {
    const { url, secret } = req.body || {};
    const result = updateSheetsConfig({ url, secret });
    if (!result.ok) {
      res.status(400).json({ error: result.error || "Gagal menyimpan konfigurasi Apps Script." });
      return;
    }
    res.json({ ok: true, sheetStatus: result.status });
  });
  app2.post("/api/admin/sheets/test", requireAdmin, async (req, res) => {
    const { url, secret } = req.body || {};
    const result = await testAppsScriptConnection(url, secret);
    if (!result.ok) {
      res.status(400).json({ error: result.error || "Gagal terhubung ke Google Apps Script.", sheetStatus: result.status });
      return;
    }
    res.json({ ok: true, sheetStatus: result.status });
  });
  app2.post("/api/admin/sheets/push", requireAdmin, async (_req, res) => {
    try {
      const overview = await pushAllToSheets();
      res.json({ ok: true, overview });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Gagal mengirim data ke Google Spreadsheet." });
    }
  });
  app2.post("/api/admin/sheets/pull", requireAdmin, async (_req, res) => {
    try {
      const overview = await pullAllFromSheets();
      res.json({ ok: true, overview });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Gagal mengambil data dari Google Spreadsheet." });
    }
  });
  app2.post("/api/admin/products", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const parsed = sanitizeProductInput(req.body || {});
      if (!parsed.ok || !parsed.product) {
        res.status(400).json({ error: parsed.error || "Data produk tidak valid." });
        return;
      }
      const categories = store.categories.includes(parsed.product.category) ? store.categories : [...store.categories, parsed.product.category];
      const nextStore = await saveStoreAsync(
        { ...store, products: [parsed.product, ...store.products], categories },
        "product_created",
        "replace_products"
      );
      res.status(201).json({ product: parsed.product, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal menyimpan produk." });
    }
  });
  app2.put("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const existing = store.products.find((p) => p.id === req.params.id);
      if (!existing) {
        res.status(404).json({ error: "Produk tidak ditemukan." });
        return;
      }
      const parsed = sanitizeProductInput(req.body || {}, existing);
      if (!parsed.ok || !parsed.product) {
        res.status(400).json({ error: parsed.error || "Data produk tidak valid." });
        return;
      }
      const categories = store.categories.includes(parsed.product.category) ? store.categories : [...store.categories, parsed.product.category];
      const nextProducts = store.products.map((p) => p.id === existing.id ? parsed.product : p);
      const nextStore = await saveStoreAsync(
        { ...store, products: nextProducts, categories },
        "product_updated",
        "replace_products"
      );
      res.json({ product: parsed.product, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal memperbarui produk." });
    }
  });
  app2.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const exists = store.products.some((p) => p.id === req.params.id);
      if (!exists) {
        res.status(404).json({ error: "Produk tidak ditemukan." });
        return;
      }
      const nextProducts = store.products.filter((p) => p.id !== req.params.id);
      const nextStore = await saveStoreAsync(
        { ...store, products: nextProducts },
        "product_deleted",
        "replace_products"
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal menghapus produk." });
    }
  });
  app2.post("/api/admin/products/bulk-import", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const incoming = req.body?.products;
      if (!Array.isArray(incoming) || incoming.length === 0) {
        res.status(400).json({ error: "Daftar produk impor kosong atau tidak valid." });
        return;
      }
      const nextProducts = [...store.products];
      const nextCategories = [...store.categories];
      let added = 0;
      let updated = 0;
      for (const rawItem of incoming.slice(0, 200)) {
        if (!rawItem || typeof rawItem !== "object") continue;
        const obj = rawItem;
        const rawId = typeof obj.id === "string" ? obj.id.trim() : "";
        const existingIdx = rawId ? nextProducts.findIndex((p) => p.id === rawId) : -1;
        const parsed = sanitizeProductInput(obj, existingIdx >= 0 ? nextProducts[existingIdx] : void 0);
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
        "products_imported",
        "replace_products"
      );
      res.json({ ok: true, added, updated, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal mengimpor produk." });
    }
  });
  app2.post("/api/admin/testimonials", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const parsed = sanitizeTestimonialInput(req.body || {});
      if (!parsed.ok || !parsed.testimonial) {
        res.status(400).json({ error: parsed.error || "Data testimoni tidak valid." });
        return;
      }
      const nextStore = await saveStoreAsync(
        { ...store, testimonials: [parsed.testimonial, ...store.testimonials] },
        "testimonial_created",
        "replace_testimonials"
      );
      res.status(201).json({ testimonial: parsed.testimonial, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal menambahkan testimoni." });
    }
  });
  app2.put("/api/admin/testimonials/:id", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const existing = store.testimonials.find((t) => t.id === req.params.id);
      if (!existing) {
        res.status(404).json({ error: "Testimoni tidak ditemukan." });
        return;
      }
      const parsed = sanitizeTestimonialInput(req.body || {}, existing);
      if (!parsed.ok || !parsed.testimonial) {
        res.status(400).json({ error: parsed.error || "Data testimoni tidak valid." });
        return;
      }
      const nextTestimonials = store.testimonials.map((t) => t.id === existing.id ? parsed.testimonial : t);
      const nextStore = await saveStoreAsync(
        { ...store, testimonials: nextTestimonials },
        "testimonial_updated",
        "replace_testimonials"
      );
      res.json({ testimonial: parsed.testimonial, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal memperbarui testimoni." });
    }
  });
  app2.delete("/api/admin/testimonials/:id", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const exists = store.testimonials.some((t) => t.id === req.params.id);
      if (!exists) {
        res.status(404).json({ error: "Testimoni tidak ditemukan." });
        return;
      }
      const nextTestimonials = store.testimonials.filter((t) => t.id !== req.params.id);
      const nextStore = await saveStoreAsync(
        { ...store, testimonials: nextTestimonials },
        "testimonial_deleted",
        "replace_testimonials"
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal menghapus testimoni." });
    }
  });
  app2.put("/api/admin/categories", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const rawCats = req.body?.categories;
      if (!Array.isArray(rawCats)) {
        res.status(400).json({ error: "Daftar kategori tidak valid." });
        return;
      }
      const cleanCats = Array.from(
        new Set(
          rawCats.filter((c) => typeof c === "string").map((c) => c.trim().slice(0, 50)).filter(Boolean)
        )
      );
      const nextStore = await saveStoreAsync(
        { ...store, categories: cleanCats },
        "categories_updated",
        "replace_categories"
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal memperbarui kategori." });
    }
  });
  app2.put("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const store = loadLocalStore();
      const nextSettings = sanitizeSettingsUpdate(req.body || {}, store.settings);
      const nextStore = await saveStoreAsync(
        { ...store, settings: nextSettings },
        "settings_updated",
        "replace_settings"
      );
      res.json({ settings: nextSettings, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal menyimpan pengaturan." });
    }
  });
  app2.post("/api/admin/import", requireAdmin, async (req, res) => {
    try {
      const incoming = req.body;
      if (!incoming || !Array.isArray(incoming.products) || !incoming.settings) {
        res.status(400).json({ error: "Format file cadangan JSON tidak valid." });
        return;
      }
      const current = loadLocalStore();
      const cleanProducts = incoming.products.slice(0, 300).map((p) => sanitizeProductInput(p)).filter((r) => r.ok && r.product).map((r) => r.product);
      const cleanTestimonials = Array.isArray(incoming.testimonials) ? incoming.testimonials.slice(0, 300).map((t) => sanitizeTestimonialInput(t)).filter((r) => r.ok && r.testimonial).map((r) => r.testimonial) : current.testimonials;
      const cleanSettings = sanitizeSettingsUpdate(incoming.settings, current.settings);
      const cleanCategories = Array.isArray(incoming.categories) ? Array.from(new Set(incoming.categories.filter((c) => typeof c === "string" && c.trim().length > 0).map((c) => c.trim()))) : current.categories;
      const nextStore = await saveStoreAsync(
        {
          products: cleanProducts,
          testimonials: cleanTestimonials,
          categories: cleanCategories,
          settings: cleanSettings,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        "store_imported",
        "sync_all"
      );
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal memulihkan cadangan." });
    }
  });
  app2.post("/api/admin/reset", requireAdmin, async (_req, res) => {
    try {
      const fresh = cloneDefaultStore();
      const nextStore = await saveStoreAsync(fresh, "store_reset", "sync_all");
      res.json({ ok: true, store: { ...nextStore, sheetStatus: getSheetConnectionStatus() } });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Gagal mereset data toko." });
    }
  });
  return app2;
}

// server/vercel-entry.ts
var app = createApiApp();
var vercel_entry_default = app;
export {
  vercel_entry_default as default
};
