import type {
  AdminOverviewData,
  AuthStatus,
  Product,
  PublicStoreData,
  SheetConnectionStatus,
  StoreData,
  StoreSettings,
  Testimonial,
} from '../types/store';

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const errMessage =
      json && typeof json === 'object' && 'error' in json && typeof (json as { error: unknown }).error === 'string'
        ? (json as { error: string }).error
        : `Permintaan gagal (${res.status})`;
    const error = new Error(errMessage) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }

  return json as T;
}

export const api = {
  getPublicStore: () => request<PublicStoreData>('/api/store'),

  getAuthStatus: () => request<AuthStatus>('/api/auth/status'),

  setupAdmin: (username: string, password: string) =>
    request<{ token: string; username: string }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  loginAdmin: (username: string, password: string) =>
    request<{ token: string; username: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  changePassword: (
    token: string,
    payload: { currentPassword: string; newPassword: string; newUsername?: string }
  ) =>
    request<{ ok: boolean }>(
      '/api/auth/change-password',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  getAdminOverview: (token: string) => request<AdminOverviewData>('/api/admin/overview', {}, token),

  updateSheetsConfig: (token: string, payload: { url: string; secret?: string }) =>
    request<{ ok: boolean; sheetStatus: SheetConnectionStatus }>(
      '/api/admin/sheets/config',
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  testSheetsConnection: (token: string, payload: { url?: string; secret?: string }) =>
    request<{ ok: boolean; sheetStatus: SheetConnectionStatus }>(
      '/api/admin/sheets/test',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  pushToSheets: (token: string) =>
    request<{ ok: boolean; overview: AdminOverviewData }>(
      '/api/admin/sheets/push',
      { method: 'POST' },
      token
    ),

  pullFromSheets: (token: string) =>
    request<{ ok: boolean; overview: AdminOverviewData }>(
      '/api/admin/sheets/pull',
      { method: 'POST' },
      token
    ),

  createProduct: (token: string, payload: Partial<Product>) =>
    request<{ product: Product; store: AdminOverviewData }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  updateProduct: (token: string, id: string, payload: Partial<Product>) =>
    request<{ product: Product; store: AdminOverviewData }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  deleteProduct: (token: string, id: string) =>
    request<{ ok: boolean; store: AdminOverviewData }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  bulkImportProducts: (token: string, products: Partial<Product>[]) =>
    request<{ ok: boolean; added: number; updated: number; store: AdminOverviewData }>(
      '/api/admin/products/bulk-import',
      { method: 'POST', body: JSON.stringify({ products }) },
      token
    ),

  createTestimonial: (token: string, payload: Partial<Testimonial>) =>
    request<{ testimonial: Testimonial; store: AdminOverviewData }>(
      '/api/admin/testimonials',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  updateTestimonial: (token: string, id: string, payload: Partial<Testimonial>) =>
    request<{ testimonial: Testimonial; store: AdminOverviewData }>(
      `/api/admin/testimonials/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  deleteTestimonial: (token: string, id: string) =>
    request<{ ok: boolean; store: AdminOverviewData }>(
      `/api/admin/testimonials/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  updateCategories: (token: string, categories: string[]) =>
    request<{ ok: boolean; store: AdminOverviewData }>(
      '/api/admin/categories',
      { method: 'PUT', body: JSON.stringify({ categories }) },
      token
    ),

  updateSettings: (token: string, payload: Partial<StoreSettings>) =>
    request<{ settings: StoreSettings; store: AdminOverviewData }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  importBackup: (token: string, data: Partial<StoreData>) =>
    request<{ ok: boolean; store: AdminOverviewData }>(
      '/api/admin/import',
      { method: 'POST', body: JSON.stringify(data) },
      token
    ),

  resetStore: (token: string) =>
    request<{ ok: boolean; store: AdminOverviewData }>(
      '/api/admin/reset',
      { method: 'POST' },
      token
    ),
};
