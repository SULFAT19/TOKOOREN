import { useState } from 'react';
import { Check, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  formatPhoneDisplay,
  formatRupiah,
} from '../lib/format';
import type { CartItem, StoreSettings } from '../types/store';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function CartDrawer({
  open,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNotify,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const message = buildWhatsAppMessage(items, settings, {
    name: customerName,
    address: customerAddress,
    note: customerNote,
  });
  const waUrl = buildWhatsAppUrl(settings.whatsappNumber, message);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      onNotify('Format pesan WhatsApp berhasil disalin.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Gagal menyalin otomatis. Silakan salin teks dari pratinjau.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Keranjang Belanja">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-drawer-in">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-black/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-brand" />
            <h2 className="text-base font-bold text-zinc-900">Keranjang Belanja</h2>
            <span className="text-xs text-zinc-500 font-mono tabular-nums">
              ({items.reduce((sum, i) => sum + i.quantity, 0)} barang)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-medium text-zinc-500 hover:text-red-600 transition-colors cursor-pointer"
              >
                Kosongkan
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg transition-colors cursor-pointer"
              aria-label="Tutup keranjang"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#F3F2EF] flex items-center justify-center text-zinc-400 mb-4">
              <ShoppingBag className="w-7 h-7 stroke-[1.5]" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900">Keranjang masih kosong</h3>
            <p className="mt-1.5 text-sm text-zinc-500 max-w-xs">
              Pilih produk favorit Anda di katalog, lalu checkout otomatis melalui WhatsApp.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-5 py-2.5 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors cursor-pointer"
            >
              Mulai Belanja
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Items list */}
              <ul className="divide-y divide-black/[0.06]">
                {items.map(({ product, quantity }) => (
                  <li key={product.id} className="py-4 first:pt-0 flex gap-3.5">
                    <div className="w-20 aspect-[4/3] rounded-lg overflow-hidden bg-[#F3F2EF] shrink-0">
                      <SafeImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-900 leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          className="p-1 -m-1 text-zinc-400 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                          aria-label={`Hapus ${product.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-500 font-mono tabular-nums">
                        {formatRupiah(product.price)} / pcs
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center border border-black/15 rounded-md bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-100 rounded-l-md cursor-pointer"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold font-mono tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity + 1)}
                            disabled={quantity >= Math.max(1, product.stock)}
                            className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 rounded-r-md cursor-pointer"
                            aria-label="Tambah jumlah"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-zinc-900 font-mono tabular-nums">
                          {formatRupiah(product.price * quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Optional buyer info */}
              <div className="pt-4 border-t border-black/[0.08] space-y-3">
                <p className="text-xs font-semibold text-zinc-900">Data Pengiriman (Opsional)</p>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama penerima"
                  className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Alamat lengkap / kota"
                  className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
                <input
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Catatan tambahan (warna, jam kirim, dll.)"
                  className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>

              {/* Exact WhatsApp Message Preview */}
              <div className="pt-4 border-t border-black/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-900">Pratinjau Pesan WhatsApp</span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-[#F6F5F3] rounded-lg text-xs text-zinc-700 whitespace-pre-wrap break-words font-sans leading-relaxed border border-black/[0.05]">
                  {message}
                </pre>
              </div>
            </div>

            {/* Sticky Checkout Footer */}
            <div className="px-5 py-4 border-t border-black/[0.08] bg-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-600">Total Harga</span>
                <span className="text-lg font-bold text-zinc-900 font-mono tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors min-h-[46px]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Beli via WhatsApp</span>
              </a>
              <p className="text-[11px] text-center text-zinc-500 tabular-nums">
                Terhubung otomatis ke Admin {settings.storeName} ({formatPhoneDisplay(settings.whatsappNumber)})
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
