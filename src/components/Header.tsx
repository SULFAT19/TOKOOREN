import { useState } from 'react';
import { Lock, Menu, ShoppingBag, X } from 'lucide-react';
import type { StorePage } from '../types/store';

interface HeaderProps {
  storeName: string;
  currentPage: StorePage;
  cartCount: number;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  isAdminAuthed: boolean;
  onNavigate: (page: StorePage) => void;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
}

const NAV_ITEMS: Array<{ id: StorePage; label: string }> = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'produk', label: 'Produk' },
  { id: 'testimoni', label: 'Testimoni' },
];

export function Header({
  storeName,
  currentPage,
  cartCount,
  promoBannerEnabled,
  promoBannerText,
  isAdminAuthed,
  onNavigate,
  onOpenCart,
  onOpenAdmin,
}: HeaderProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showBanner = promoBannerEnabled && promoBannerText.trim().length > 0 && !bannerDismissed;

  const handleNavClick = (page: StorePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="sticky top-0 z-40">
      {showBanner && (
        <div className="bg-[#18181B] text-white h-9 px-4 flex items-center justify-center relative text-xs font-medium">
          <p className="truncate pr-6 text-center">{promoBannerText}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            className="absolute right-3 p-1 text-zinc-400 hover:text-white transition-colors"
            aria-label="Tutup pengumuman"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-white/95 backdrop-blur-md border-b border-black/[0.08]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('beranda')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-md"
          >
            <span className="inline-flex w-7 h-7 rounded-lg bg-brand items-center justify-center shrink-0" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-brand-contrast" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M6 8h12l-1.2 10.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 8Z" strokeLinejoin="round" />
                <path d="M9 8a3 3 0 0 1 6 0" strokeLinecap="round" />
              </svg>
            </span>
            <span className="font-display">{storeName || 'Toko Oren'}</span>
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-zinc-900 font-semibold' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute left-0 right-0 -bottom-[1.25rem] h-[2px] bg-brand"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Cart Action + Small Discrete Padlock Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-brand hover:bg-brand-hover text-brand-contrast rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              aria-label={`Buka keranjang (${cartCount} barang)`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="tabular-nums font-mono text-xs bg-black/15 px-1.5 py-0.5 rounded">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                isAdminAuthed
                  ? 'border-brand/40 bg-brand-soft text-brand'
                  : 'border-black/10 text-zinc-400 hover:text-zinc-800 hover:border-black/25 hover:bg-zinc-50'
              }`}
              aria-label="Akses Dasbor Admin"
              title={isAdminAuthed ? 'Buka Dasbor Admin' : 'Login Admin'}
            >
              <Lock className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors shrink-0"
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation sheet */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-black/[0.06] bg-white px-4 py-3 flex flex-col gap-1"
            aria-label="Navigasi seluler"
          >
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                    active ? 'bg-brand-soft text-brand font-semibold' : 'text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>
    </div>
  );
}
