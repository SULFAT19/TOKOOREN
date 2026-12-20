import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Upload, X } from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../lib/defaults';
import type { Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface AdminProductModalProps {
  open: boolean;
  product: Product | null;
  categories: string[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: Partial<Product>, existingId?: string) => Promise<void>;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser gagal memproses gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminProductModal({
  open,
  product,
  categories,
  saving,
  onClose,
  onSave,
}: AdminProductModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [featured, setFeatured] = useState(true);
  const [active, setActive] = useState(true);
  const [imageTab, setImageTab] = useState<'url' | 'upload' | 'studio'>('url');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (product) {
      setName(product.name);
      setCategory(product.category);
      setPrice(String(product.price));
      setCompareAtPrice(product.compareAtPrice ? String(product.compareAtPrice) : '');
      setStock(String(product.stock));
      setLabel(product.label || '');
      setDescription(product.description || '');
      setImageUrl(product.imageUrl || '');
      setFeatured(product.featured);
      setActive(product.active);
    } else {
      setName('');
      setCategory(categories[0] || 'Gaya Hidup');
      setPrice('');
      setCompareAtPrice('');
      setStock('10');
      setLabel('');
      setDescription('');
      setImageUrl(STUDIO_IMAGE_PRESETS[1].url);
      setFeatured(true);
      setActive(true);
    }
    setImageTab('url');
  }, [open, product, categories]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Mohon pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 8 MB.');
      return;
    }
    try {
      setError(null);
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numPrice = Number(price);
    const numStock = Number(stock);
    if (!name.trim()) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice < 0) {
      setError('Harga produk harus berupa angka valid.');
      return;
    }
    if (!Number.isFinite(numStock) || numStock < 0) {
      setError('Stok harus berupa angka 0 atau lebih.');
      return;
    }

    await onSave(
      {
        name: name.trim(),
        category: category.trim() || 'Umum',
        price: Math.round(numPrice),
        compareAtPrice: compareAtPrice.trim() ? Math.round(Number(compareAtPrice)) : undefined,
        stock: Math.round(numStock),
        label: label.trim() || undefined,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        featured,
        active,
      },
      product?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl border border-black/10 shadow-2xl flex flex-col overflow-hidden animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.08] flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-zinc-900">
            {product ? 'Edit Produk' : 'Tambah Produk Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg cursor-pointer"
            aria-label="Tutup form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          {/* Image picker & preview */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-4 aspect-[4/3] rounded-xl overflow-hidden bg-[#F3F2EF] border border-black/[0.08]">
              <SafeImage src={imageUrl} alt="Pratinjau produk" fallbackLabel="Belum ada gambar" className="w-full h-full object-cover" />
            </div>

            <div className="sm:col-span-8 space-y-3">
              <div className="inline-flex p-1 bg-zinc-100 rounded-lg gap-1">
                <button
                  type="button"
                  onClick={() => setImageTab('url')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    imageTab === 'url' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  URL
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab('upload')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    imageTab === 'upload' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Unggah
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab('studio')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    imageTab === 'studio' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Galeri Studio
                </button>
              </div>

              {imageTab === 'url' && (
                <div className="space-y-1">
                  <input
                    type="text"
                    value={imageUrl.startsWith('data:') ? '' : imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://contoh.com/foto-produk.jpg atau /src/assets/..."
                    className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                  />
                  <p className="text-[11px] text-zinc-500">
                    Masukkan tautan gambar produk langsung (HTTPS) atau unggah file dari perangkat Anda.
                  </p>
                </div>
              )}

              {imageTab === 'upload' && (
                <div className="space-y-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full px-4 py-4 border-2 border-dashed border-black/15 hover:border-brand rounded-xl text-sm font-medium text-zinc-700 hover:text-brand transition-colors cursor-pointer"
                  >
                    Klik untuk memilih foto dari komputer / HP
                  </button>
                  <p className="text-[11px] text-zinc-500">
                    Gambar akan otomatis dioptimalkan agar toko tetap ringan dan cepat dibuka.
                  </p>
                </div>
              )}

              {imageTab === 'studio' && (
                <div className="grid grid-cols-3 gap-2">
                  {STUDIO_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        imageUrl === preset.url ? 'border-brand' : 'border-transparent hover:border-black/20'
                      }`}
                      title={preset.label}
                    >
                      <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Nama Produk *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Tumbler Oren Insulated 600ml"
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Kategori *</label>
              <input
                list="product-categories-list"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Pilih atau ketik kategori baru"
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                required
              />
              <datalist id="product-categories-list">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Label Singkat (Opsional)</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Contoh: Terlaris, Baru, Promo"
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Harga Jual (Rp) *</label>
              <input
                type="number"
                min="0"
                step="100"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="150000"
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Harga Coret / Asli (Opsional)</label>
              <input
                type="number"
                min="0"
                step="100"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="199000"
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Jumlah Stok *</label>
              <input
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">Deskripsi Produk</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan keunggulan, material, ukuran, atau isi paket produk ini..."
              className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-y"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-zinc-800 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#FF7B00]"
              />
              <span>Tampilkan di Beranda (Unggulan)</span>
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-zinc-800 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-[#FF7B00]"
              />
              <span>Aktif (Tampil di Katalog Pembeli)</span>
            </label>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-black/[0.08] bg-zinc-50/70 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-zinc-700 bg-white border border-black/15 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Menyimpan...' : product ? 'Simpan Perubahan' : 'Tambahkan Produk'}
          </button>
        </div>
      </form>
    </div>
  );
}
