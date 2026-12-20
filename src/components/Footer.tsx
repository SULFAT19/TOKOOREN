import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, formatPhoneDisplay } from '../lib/format';
import type { StorePage, StoreSettings } from '../types/store';

interface FooterProps {
  settings: StoreSettings;
  onNavigate: (page: StorePage) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Halo Admin ${settings.storeName}, saya ingin bertanya mengenai produk di toko Anda.`
  );

  const go = (page: StorePage) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white border-t border-black/[0.08] mt-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <div className="text-xl font-bold font-display tracking-tight text-zinc-900">
              {settings.storeName}
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed max-w-sm">
              {settings.tagline}
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-black/10 hover:border-brand hover:text-brand text-zinc-900 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">{formatPhoneDisplay(settings.whatsappNumber)}</span>
            </a>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-sm font-semibold text-zinc-900">Navigasi</h4>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li>
                <button type="button" onClick={() => go('beranda')} className="hover:text-brand transition-colors cursor-pointer">
                  Beranda
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('produk')} className="hover:text-brand transition-colors cursor-pointer">
                  Katalog Produk
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('testimoni')} className="hover:text-brand transition-colors cursor-pointer">
                  Testimoni Pembeli
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-sm font-semibold text-zinc-900">Informasi Toko</h4>
            <div className="space-y-1.5 text-sm text-zinc-600 leading-relaxed">
              {settings.address && <p>{settings.address}</p>}
              {settings.businessHours && <p>{settings.businessHours}</p>}
              {settings.email && <p>{settings.email}</p>}
              {settings.instagramHandle && <p>Instagram: {settings.instagramHandle}</p>}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-black/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-500">
          <p>{settings.copyrightText}</p>
          <p>Pemesanan cepat & terverifikasi melalui WhatsApp resmi toko.</p>
        </div>
      </div>
    </footer>
  );
}
