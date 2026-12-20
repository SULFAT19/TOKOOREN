import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DEFAULT_STORE_DATA } from '../src/lib/defaults';
import { isValidHexColor, sanitizeImageUrl, sanitizePhone } from '../src/lib/format';
import type {
  AdminOverviewData,
  AuthStatus,
  Product,
  PublicStoreData,
  SheetConnectionStatus,
  StoreData,
  StoreSettings,
  Testimonial,
} from '../src/types/store';

interface StoredAuthRecord {
  username: string;
  salt: string;
  passwordHash: string;
  updatedAt: string;
}

interface StoredSheetsConfig {
  url: string;
  secret: string;
  lastSyncedAt?: string;
  lastError?: string;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
}

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? path.join('/tmp', 'toko-oren-data') : path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');
const SHEETS_FILE = path.join(DATA_DIR, 'sheets-config.json');

const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24;
const SHEET_CACHE_TTL_MS = 4000;

let memoryStore: StoreData | null = null;
let memoryAuth: StoredAuthRecord | null = null;
let memorySheetsConfig: StoredSheetsConfig | null = null;
let lastSheetFetchAt = 0;

type SseListener = (event: { type: string; updatedAt: string }) => void;
const sseListeners = new Set<SseListener>();

export function subscribeStoreEvents(listener: SseListener): () => void {
  sseListeners.add(listener);
  return () => {
    sseListeners.delete(listener);
  };
}

function broadcastUpdate(type: string, updatedAt: string): void {
  const payload = { type, updatedAt };
  for (const listener of sseListeners) {
    try {
      listener(payload);
    } catch {
      sseListeners.delete(listener);
    }
  }
}

function ensureDataDir(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

function cloneDefaultStore(): StoreData {
  return JSON.parse(JSON.stringify(DEFAULT_STORE_DATA)) as StoreData;
}

function atomicWriteJson(filePath: string, data: unknown): void {
  if (!ensureDataDir()) return;
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

// --- Google Apps Script URL Validation & Config ---

export function isValidAppsScriptUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'script.google.com' || host === 'script.googleusercontent.com';
  } catch {
    return false;
  }
}

const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbx8ugMGipqIyiiOa_ko4Axxvg6nCsY6Aepq6iwDdvrLw6rh-Jt2kDXimJLcMP9-2jNd/exec';

function loadSheetsConfig(): StoredSheetsConfig {
  const envUrl = (process.env.APPS_SCRIPT_URL || '').trim();
  const envSecret = (process.env.APPS_SCRIPT_SECRET || '').trim();

  if (envUrl && isValidAppsScriptUrl(envUrl)) {
    return {
      url: envUrl,
      secret: envSecret,
      lastSyncedAt: memorySheetsConfig?.lastSyncedAt,
      lastError: memorySheetsConfig?.lastError,
      spreadsheetName: memorySheetsConfig?.spreadsheetName,
      spreadsheetUrl: memorySheetsConfig?.spreadsheetUrl,
    };
  }

  if (memorySheetsConfig) return memorySheetsConfig;

  if (ensureDataDir() && fs.existsSync(SHEETS_FILE)) {
    try {
      const raw = fs.readFileSync(SHEETS_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoredSheetsConfig>;
      const cfg: StoredSheetsConfig = {
        url: typeof parsed.url === 'string' && isValidAppsScriptUrl(parsed.url) ? parsed.url.trim() : DEFAULT_APPS_SCRIPT_URL,
        secret: typeof parsed.secret === 'string' ? parsed.secret.trim() : '',
        lastSyncedAt: parsed.lastSyncedAt,
        lastError: parsed.lastError,
        spreadsheetName: parsed.spreadsheetName,
        spreadsheetUrl: parsed.spreadsheetUrl,
      };
      memorySheetsConfig = cfg;
      return cfg;
    } catch {
      // Ignore corrupt config file
    }
  }

  const defaultCfg: StoredSheetsConfig = { url: DEFAULT_APPS_SCRIPT_URL, secret: '' };
  memorySheetsConfig = defaultCfg;
  return defaultCfg;
}

function persistSheetsConfig(cfg: StoredSheetsConfig): void {
  memorySheetsConfig = cfg;
  const envUrl = (process.env.APPS_SCRIPT_URL || '').trim();
  if (envUrl && isValidAppsScriptUrl(envUrl)) return;
  try {
    atomicWriteJson(SHEETS_FILE, cfg);
  } catch {
    // Keep in memory
  }
}

export function getSheetConnectionStatus(): SheetConnectionStatus {
  const envUrl = (process.env.APPS_SCRIPT_URL || '').trim();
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
    spreadsheetUrl: cfg.spreadsheetUrl,
  };
}

export function updateSheetsConfig(input: { url?: string; secret?: string }): { ok: boolean; error?: string; status?: SheetConnectionStatus } {
  const envUrl = (process.env.APPS_SCRIPT_URL || '').trim();
  if (envUrl && isValidAppsScriptUrl(envUrl)) {
    return { ok: false, error: 'URL Apps Script dikunci melalui environment variable APPS_SCRIPT_URL.' };
  }

  const nextUrl = (input.url ?? '').trim();
  if (nextUrl && !isValidAppsScriptUrl(nextUrl)) {
    return {
      ok: false,
      error: 'URL tidak valid. Pastikan menggunakan URL HTTPS Web App dari script.google.com (berakhiran /exec).',
    };
  }

  const current = loadSheetsConfig();
  const nextCfg: StoredSheetsConfig = {
    url: nextUrl,
    secret: typeof input.secret === 'string' ? input.secret.trim() : current.secret,
    lastSyncedAt: nextUrl === current.url ? current.lastSyncedAt : undefined,
    lastError: undefined,
    spreadsheetName: nextUrl === current.url ? current.spreadsheetName : undefined,
    spreadsheetUrl: nextUrl === current.url ? current.spreadsheetUrl : undefined,
  };

  persistSheetsConfig(nextCfg);
  lastSheetFetchAt = 0;
  return { ok: true, status: getSheetConnectionStatus() };
}

function normalizeRemoteStore(remote: Record<string, unknown>, fallback: StoreData): StoreData {
  const products = Array.isArray(remote.products)
    ? remote.products
        .map((p) => sanitizeProductInput((p || {}) as Record<string, unknown>))
        .filter((r) => r.ok && r.product)
        .map((r) => r.product!)
    : fallback.products;

  const testimonials = Array.isArray(remote.testimonials)
    ? remote.testimonials
        .map((t) => sanitizeTestimonialInput((t || {}) as Record<string, unknown>))
        .filter((r) => r.ok && r.testimonial)
        .map((r) => r.testimonial!)
    : fallback.testimonials;

  const categories = Array.isArray(remote.categories) && remote.categories.length > 0
    ? Array.from(new Set(remote.categories.map((c) => String(c || '').trim()).filter(Boolean)))
    : fallback.categories;

  const settings =
    remote.settings && typeof remote.settings === 'object'
      ? sanitizeSettingsUpdate(remote.settings as Record<string, unknown>, fallback.settings)
      : fallback.settings;

  return {
    products,
    testimonials,
    categories,
    settings,
    updatedAt: typeof remote.updatedAt === 'string' ? remote.updatedAt : new Date().toISOString(),
  };
}

async function fetchAppsScriptGet(url: string): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`Google Apps Script merespons HTTP ${res.status}`);
  }
  const text = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error('Respons bukan JSON valid. Pastikan Deployment diatur "Siapa saja (Anyone)".');
  }
  if (parsed.ok === false) {
    throw new Error(typeof parsed.error === 'string' ? parsed.error : 'Gagal membaca spreadsheet.');
  }
  return parsed;
}

async function postAppsScript(
  url: string,
  secret: string,
  action: string,
  payload: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, secret, payload }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Google Apps Script merespons HTTP ${res.status}`);
  }
  const text = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error('Respons Apps Script bukan JSON valid. Pastikan Deployment Web App sudah benar.');
  }
  if (parsed.ok === false) {
    throw new Error(typeof parsed.error === 'string' ? parsed.error : 'Aksi ke Google Spreadsheet gagal.');
  }
  return parsed;
}

export async function testAppsScriptConnection(
  overrideUrl?: string,
  overrideSecret?: string
): Promise<{ ok: boolean; status?: SheetConnectionStatus; error?: string }> {
  const current = loadSheetsConfig();
  const targetUrl = (overrideUrl !== undefined ? overrideUrl : current.url).trim();
  const targetSecret = overrideSecret !== undefined ? overrideSecret.trim() : current.secret;

  if (!isValidAppsScriptUrl(targetUrl)) {
    return {
      ok: false,
      error: 'URL Apps Script harus HTTPS dari script.google.com.',
    };
  }

  try {
    const res = await postAppsScript(targetUrl, targetSecret, 'ping');
    const nextCfg: StoredSheetsConfig = {
      url: targetUrl,
      secret: targetSecret,
      lastSyncedAt: new Date().toISOString(),
      lastError: undefined,
      spreadsheetName: typeof res.spreadsheetName === 'string' ? res.spreadsheetName : undefined,
      spreadsheetUrl: typeof res.spreadsheetUrl === 'string' ? res.spreadsheetUrl : undefined,
    };
    persistSheetsConfig(nextCfg);
    lastSheetFetchAt = 0;
    return { ok: true, status: getSheetConnectionStatus() };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal menghubungi Google Apps Script.';
    persistSheetsConfig({ ...current, lastError: msg });
    return { ok: false, error: msg, status: getSheetConnectionStatus() };
  }
}

// --- Store Persistence (Local JSON + Google Apps Script Live Sync) ---

export function loadLocalStore(): StoreData {
  if (ensureDataDir() && fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      if (parsed && Array.isArray(parsed.products) && parsed.settings) {
        const merged: StoreData = {
          products: parsed.products,
          testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : [],
          categories: Array.isArray(parsed.categories) ? parsed.categories : [...DEFAULT_STORE_DATA.categories],
          settings: { ...DEFAULT_STORE_DATA.settings, ...parsed.settings },
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
        memoryStore = merged;
        return merged;
      }
    } catch {
      // Fall through to memory cache / default seed
    }
  }

  if (memoryStore) return memoryStore;

  const fresh = cloneDefaultStore();
  memoryStore = fresh;
  try {
    atomicWriteJson(STORE_FILE, fresh);
  } catch {
    // Ignore read-only fs errors
  }
  return fresh;
}

function saveLocalStore(data: StoreData): StoreData {
  const next: StoreData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  memoryStore = next;
  try {
    atomicWriteJson(STORE_FILE, next);
  } catch {
    // Keep memoryStore active
  }
  return next;
}

export async function loadStoreAsync(forceRefresh = false): Promise<{ store: StoreData; source: 'sheets' | 'local' }> {
  const cfg = loadSheetsConfig();
  const local = loadLocalStore();

  if (!cfg.url || !isValidAppsScriptUrl(cfg.url)) {
    return { store: local, source: 'local' };
  }

  const now = Date.now();
  if (!forceRefresh && memoryStore && now - lastSheetFetchAt < SHEET_CACHE_TTL_MS) {
    return { store: memoryStore, source: 'sheets' };
  }

  try {
    const remote = await fetchAppsScriptGet(cfg.url);
    const hasData =
      (Array.isArray(remote.products) && remote.products.length > 0) ||
      (Array.isArray(remote.testimonials) && remote.testimonials.length > 0) ||
      (remote.settings && typeof remote.settings === 'object' && Object.keys(remote.settings as object).length > 0);

    if (hasData) {
      const normalized = normalizeRemoteStore(remote, local);
      saveLocalStore(normalized);
      lastSheetFetchAt = now;
      persistSheetsConfig({ ...cfg, lastSyncedAt: new Date().toISOString(), lastError: undefined });
      return { store: normalized, source: 'sheets' };
    }

    // Sheet is brand-new and empty: return local defaults without overwriting until admin pushes
    lastSheetFetchAt = now;
    return { store: local, source: 'sheets' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mengambil data dari Google Spreadsheet.';
    persistSheetsConfig({ ...cfg, lastError: msg });
    return { store: local, source: 'local' };
  }
}

export async function saveStoreAsync(
  data: StoreData,
  eventType = 'store_updated',
  syncAction: 'sync_all' | 'replace_products' | 'replace_testimonials' | 'replace_categories' | 'replace_settings' = 'sync_all'
): Promise<StoreData> {
  const next = saveLocalStore(data);
  const cfg = loadSheetsConfig();

  if (cfg.url && isValidAppsScriptUrl(cfg.url)) {
    try {
      const payload: Record<string, unknown> =
        syncAction === 'replace_products'
          ? { products: next.products, categories: next.categories }
          : syncAction === 'replace_testimonials'
          ? { testimonials: next.testimonials }
          : syncAction === 'replace_categories'
          ? { categories: next.categories }
          : syncAction === 'replace_settings'
          ? { settings: next.settings }
          : {
              products: next.products,
              testimonials: next.testimonials,
              categories: next.categories,
              settings: next.settings,
            };

      await postAppsScript(cfg.url, cfg.secret, syncAction, payload);
      lastSheetFetchAt = Date.now();
      persistSheetsConfig({ ...cfg, lastSyncedAt: new Date().toISOString(), lastError: undefined });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan ke Google Spreadsheet.';
      persistSheetsConfig({ ...cfg, lastError: msg });
      throw new Error(`Perubahan disimpan lokal, namun gagal sinkron ke Google Spreadsheet: ${msg}`);
    }
  }

  broadcastUpdate(eventType, next.updatedAt);
  return next;
}

export async function getPublicStoreAsync(): Promise<PublicStoreData> {
  const { store, source } = await loadStoreAsync();
  return {
    products: store.products.filter((p) => p.active),
    testimonials: store.testimonials,
    categories: store.categories,
    settings: store.settings,
    updatedAt: store.updatedAt,
    source,
  };
}

export async function getAdminOverviewAsync(): Promise<AdminOverviewData> {
  const { store } = await loadStoreAsync(true);
  return {
    ...store,
    sheetStatus: getSheetConnectionStatus(),
  };
}

export async function pushAllToSheets(): Promise<AdminOverviewData> {
  const cfg = loadSheetsConfig();
  if (!cfg.url || !isValidAppsScriptUrl(cfg.url)) {
    throw new Error('URL Google Apps Script belum diatur.');
  }
  const local = loadLocalStore();
  await postAppsScript(cfg.url, cfg.secret, 'sync_all', {
    products: local.products,
    testimonials: local.testimonials,
    categories: local.categories,
    settings: local.settings,
  });
  lastSheetFetchAt = Date.now();
  persistSheetsConfig({ ...cfg, lastSyncedAt: new Date().toISOString(), lastError: undefined });
  broadcastUpdate('sheets_pushed', local.updatedAt);
  return { ...local, sheetStatus: getSheetConnectionStatus() };
}

export async function pullAllFromSheets(): Promise<AdminOverviewData> {
  const cfg = loadSheetsConfig();
  if (!cfg.url || !isValidAppsScriptUrl(cfg.url)) {
    throw new Error('URL Google Apps Script belum diatur.');
  }
  const remote = await fetchAppsScriptGet(cfg.url);
  const local = loadLocalStore();
  const normalized = normalizeRemoteStore(remote, local);
  saveLocalStore(normalized);
  lastSheetFetchAt = Date.now();
  persistSheetsConfig({ ...cfg, lastSyncedAt: new Date().toISOString(), lastError: undefined });
  broadcastUpdate('sheets_pulled', normalized.updatedAt);
  return { ...normalized, sheetStatus: getSheetConnectionStatus() };
}

// --- Auth Helpers ---

function getEnvAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || 'adminoren').trim();
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function loadAuthRecord(): StoredAuthRecord | null {
  if (memoryAuth) return memoryAuth;
  if (ensureDataDir() && fs.existsSync(AUTH_FILE)) {
    try {
      const raw = fs.readFileSync(AUTH_FILE, 'utf8');
      const parsed = JSON.parse(raw) as StoredAuthRecord;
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

function saveAuthRecord(record: StoredAuthRecord): void {
  memoryAuth = record;
  try {
    atomicWriteJson(AUTH_FILE, record);
  } catch {
    // Keep in memory if read-only
  }
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAuthStatus(): AuthStatus {
  const envConfigured = getEnvAdminPassword().length > 0;
  const saved = loadAuthRecord();
  return {
    initialized: envConfigured || Boolean(saved),
    envConfigured,
    defaultUsername: envConfigured ? getEnvAdminUsername() : saved?.username || getEnvAdminUsername(),
  };
}

export function setupInitialAdmin(usernameInput: string, passwordInput: string): { ok: boolean; error?: string; username?: string } {
  if (getEnvAdminPassword().length > 0) {
    return { ok: false, error: 'Kredensial admin sudah dikunci melalui environment variable server.' };
  }
  if (loadAuthRecord()) {
    return { ok: false, error: 'Akun admin sudah diaktifkan sebelumnya. Silakan login.' };
  }

  const username = (usernameInput || '').trim();
  const password = passwordInput || '';

  if (username.length < 3 || username.length > 40) {
    return { ok: false, error: 'Username harus terdiri dari 3 hingga 40 karakter.' };
  }
  if (password.length < 4 || password.length > 100) {
    return { ok: false, error: 'Password minimal 4 karakter.' };
  }

  const { salt, hash } = hashPassword(password);
  saveAuthRecord({
    username,
    salt,
    passwordHash: hash,
    updatedAt: new Date().toISOString(),
  });

  return { ok: true, username };
}

export function verifyAdminCredentials(usernameInput: string, passwordInput: string): boolean {
  const username = (usernameInput || '').trim();
  const password = passwordInput || '';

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

export function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
  newUsername?: string
): { ok: boolean; error?: string } {
  if (getEnvAdminPassword().length > 0) {
    return {
      ok: false,
      error: 'Password dikelola melalui environment variable ADMIN_PASSWORD di server / Vercel.',
    };
  }
  const saved = loadAuthRecord();
  if (!saved) return { ok: false, error: 'Akun admin belum diaktifkan.' };
  if (!verifyAdminCredentials(saved.username, currentPassword)) {
    return { ok: false, error: 'Password lama tidak sesuai.' };
  }
  if ((newPassword || '').length < 4) {
    return { ok: false, error: 'Password baru minimal 4 karakter.' };
  }
  const username = (newUsername || saved.username).trim();
  if (username.length < 3 || username.length > 40) {
    return { ok: false, error: 'Username harus 3 hingga 40 karakter.' };
  }
  const { salt, hash } = hashPassword(newPassword);
  saveAuthRecord({
    username,
    salt,
    passwordHash: hash,
    updatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

export function createSessionToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
      jti: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8'
  ).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): { valid: boolean; username?: string } {
  if (!token || typeof token !== 'string') return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeStringEqual(signature, expectedSig)) return { valid: false };
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (decoded.role !== 'admin' || !decoded.exp || decoded.exp < Date.now()) {
      return { valid: false };
    }
    return { valid: true, username: decoded.sub };
  } catch {
    return { valid: false };
  }
}

// --- Input Sanitizers ---

export function sanitizeProductInput(raw: Record<string, unknown>, existing?: Product): { ok: boolean; product?: Product; error?: string } {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const category = typeof raw.category === 'string' ? raw.category.trim() : 'Umum';
  const price = Number(raw.price);
  const compareAtRaw =
    raw.compareAtPrice === '' || raw.compareAtPrice === undefined || raw.compareAtPrice === null
      ? undefined
      : Number(raw.compareAtPrice);
  const stock = Number(raw.stock);
  const description = typeof raw.description === 'string' ? raw.description.trim() : '';
  const label = typeof raw.label === 'string' ? raw.label.trim().slice(0, 32) : undefined;
  const imageUrlRaw = typeof raw.imageUrl === 'string' ? raw.imageUrl.trim() : '';
  const safeUrl = sanitizeImageUrl(imageUrlRaw);

  if (!name || name.length > 140) {
    return { ok: false, error: 'Nama produk wajib diisi (maks. 140 karakter).' };
  }
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000_000) {
    return { ok: false, error: 'Harga produk tidak valid.' };
  }
  if (compareAtRaw !== undefined && (!Number.isFinite(compareAtRaw) || compareAtRaw < 0 || compareAtRaw > 1_000_000_000)) {
    return { ok: false, error: 'Harga coret tidak valid.' };
  }
  if (!Number.isFinite(stock) || stock < 0 || stock > 1_000_000) {
    return { ok: false, error: 'Stok produk tidak valid.' };
  }

  const now = new Date().toISOString();
  const product: Product = {
    id: existing?.id || (typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 60) : `prod-${crypto.randomBytes(5).toString('hex')}`),
    name,
    category: category || 'Umum',
    price: Math.round(price),
    compareAtPrice: compareAtRaw && compareAtRaw > 0 ? Math.round(compareAtRaw) : undefined,
    stock: Math.round(stock),
    imageUrl: safeUrl,
    description: description.slice(0, 2000),
    label: label || undefined,
    featured: typeof raw.featured === 'boolean' ? raw.featured : existing?.featured ?? false,
    active: typeof raw.active === 'boolean' ? raw.active : existing?.active ?? true,
    createdAt: existing?.createdAt || (typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now),
    updatedAt: now,
  };
  return { ok: true, product };
}

export function sanitizeTestimonialInput(
  raw: Record<string, unknown>,
  existing?: Testimonial
): { ok: boolean; testimonial?: Testimonial; error?: string } {
  const customerName = typeof raw.customerName === 'string' ? raw.customerName.trim() : '';
  const customerRole = typeof raw.customerRole === 'string' ? raw.customerRole.trim() : '';
  const comment = typeof raw.comment === 'string' ? raw.comment.trim() : '';
  const productName = typeof raw.productName === 'string' ? raw.productName.trim() : '';
  const date = typeof raw.date === 'string' && raw.date.trim() ? raw.date.trim() : new Date().toISOString().slice(0, 10);
  const ratingNum = Number(raw.rating);

  if (!customerName || customerName.length > 100) {
    return { ok: false, error: 'Nama pembeli wajib diisi (maks. 100 karakter).' };
  }
  if (!comment || comment.length > 1200) {
    return { ok: false, error: 'Isi testimoni wajib diisi (maks. 1200 karakter).' };
  }
  if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return { ok: false, error: 'Rating harus antara 1 sampai 5.' };
  }

  const testimonial: Testimonial = {
    id: existing?.id || (typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 60) : `testi-${crypto.randomBytes(5).toString('hex')}`),
    customerName,
    customerRole: customerRole.slice(0, 100),
    rating: Math.round(ratingNum),
    comment,
    productName: productName.slice(0, 140),
    date: date.slice(0, 20),
    featured: typeof raw.featured === 'boolean' ? raw.featured : existing?.featured ?? false,
    createdAt: existing?.createdAt || (typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date().toISOString()),
  };

  return { ok: true, testimonial };
}

export function sanitizeSettingsUpdate(raw: Record<string, unknown>, current: StoreSettings): StoreSettings {
  const next: StoreSettings = { ...current };

  const assignStr = (key: keyof StoreSettings, maxLen: number) => {
    if (typeof raw[key] === 'string') {
      (next[key] as string) = (raw[key] as string).trim().slice(0, maxLen);
    }
  };

  assignStr('storeName', 60);
  assignStr('tagline', 300);
  assignStr('whatsappGreeting', 180);
  assignStr('promoBannerText', 240);
  assignStr('heroTitle', 160);
  assignStr('heroSubtitle', 400);
  assignStr('heroCtaText', 40);
  assignStr('heroSecondaryCtaText', 40);
  assignStr('aboutTitle', 120);
  assignStr('aboutDescription', 400);
  assignStr('address', 200);
  assignStr('businessHours', 120);
  assignStr('email', 120);
  assignStr('instagramHandle', 60);
  assignStr('copyrightText', 160);

  if (typeof raw.themeColor === 'string' && isValidHexColor(raw.themeColor)) {
    next.themeColor = raw.themeColor.trim().toUpperCase();
  }
  if (typeof raw.whatsappNumber === 'string') {
    next.whatsappNumber = sanitizePhone(raw.whatsappNumber);
  }
  if (typeof raw.promoBannerEnabled === 'boolean') {
    next.promoBannerEnabled = raw.promoBannerEnabled;
  }
  if (typeof raw.heroImageUrl === 'string') {
    const safeHero = sanitizeImageUrl(raw.heroImageUrl);
    if (safeHero) next.heroImageUrl = safeHero;
  }
  if (Array.isArray(raw.highlights)) {
    next.highlights = raw.highlights
      .slice(0, 6)
      .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
      .map((h) => ({
        title: typeof h.title === 'string' ? h.title.trim().slice(0, 80) : '',
        description: typeof h.description === 'string' ? h.description.trim().slice(0, 220) : '',
      }))
      .filter((h) => h.title.length > 0);
  }

  return next;
}

export { cloneDefaultStore };
