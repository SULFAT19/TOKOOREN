import { useEffect, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { buildWhatsAppMessage, buildWhatsAppUrl, formatRupiah } from '../lib/format';
import type { Product, StoreSettings } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductModalProps {
  product: Product | null;
  settings: StoreSettings;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductModal({
  product,
  settings,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);
  const directMessage = buildWhatsAppMessage([{ product, quantity }], settings);
  const directWaUrl = buildWhatsAppUrl(settings.whatsappNumber, directMessage);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-black/10 shadow-2xl grid grid-cols-1 md:grid-cols-12 animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:col-span-6 bg-[#F3F2EF] aspect-[4/3] md:aspect-auto md:min-h-[420px] relative">
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            className="md:hidden absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 text-zinc-800 flex items-center justify-center shadow"
            aria-label="Tutup detail produk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className={outOfStock ? 'text-red-600 font-medium' : 'text-zinc-600'}>
                {outOfStock ? 'Stok habis' : `Tersedia ${product.stock} pcs`}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="hidden md:inline-flex p-1.5 -m-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg transition-colors cursor-pointer"
              aria-label="Tutup detail produk"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2 id="pdp-title" className="mt-2 text-2xl font-bold text-zinc-900 leading-tight text-balance">
            {product.name}
          </h2>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-zinc-900 font-mono tabular-nums">
              {formatRupiah(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-sm text-zinc-400 line-through font-mono tabular-nums">
                {formatRupiah(product.compareAtPrice)}
              </span>
            )}
          </div>

          <div className="mt-5 pt-5 border-t border-black/[0.07]">
            <h3 className="text-xs font-semibold text-zinc-900 mb-2">Deskripsi Produk</h3>
            <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">
              {product.description || 'Belum ada deskripsi rinci untuk produk ini.'}
            </p>
          </div>

          <div className="mt-auto pt-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-zinc-700">Jumlah</span>
              <div className="inline-flex items-center border border-black/15 rounded-lg bg-white">
                <button
                  type="button"
                  disabled={outOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 rounded-l-lg transition-colors cursor-pointer"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-semibold font-mono tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || quantity >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="w-10 h-10 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 rounded-r-lg transition-colors cursor-pointer"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors cursor-pointer disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed min-h-[44px]"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>{outOfStock ? 'Stok Habis' : `Tambah · ${formatRupiah(product.price * quantity)}`}</span>
              </button>

              {!outOfStock && (
                <a
                  href={directWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border border-black/15 text-zinc-900 hover:border-brand hover:text-brand transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Beli via WA</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
