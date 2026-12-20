export type StorePage = 'beranda' | 'produk' | 'testimoni';

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  imageUrl: string;
  description: string;
  label?: string;
  featured: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  customerName: string;
  customerRole: string;
  rating: number;
  comment: string;
  productName: string;
  date: string;
  featured: boolean;
  createdAt: string;
}

export interface StoreHighlight {
  title: string;
  description: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  themeColor: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroSecondaryCtaText: string;
  heroImageUrl: string;
  aboutTitle: string;
  aboutDescription: string;
  highlights: StoreHighlight[];
  address: string;
  businessHours: string;
  email: string;
  instagramHandle: string;
  copyrightText: string;
}

export interface SheetConnectionStatus {
  configured: boolean;
  envManaged: boolean;
  url: string;
  hasSecret: boolean;
  lastSyncedAt?: string;
  lastError?: string;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
}

export interface StoreData {
  products: Product[];
  testimonials: Testimonial[];
  categories: string[];
  settings: StoreSettings;
  updatedAt: string;
}

export interface PublicStoreData {
  products: Product[];
  testimonials: Testimonial[];
  categories: string[];
  settings: StoreSettings;
  updatedAt: string;
  source: 'sheets' | 'local';
}

export interface AdminOverviewData extends StoreData {
  sheetStatus: SheetConnectionStatus;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface AuthStatus {
  initialized: boolean;
  envConfigured: boolean;
  defaultUsername: string;
}
