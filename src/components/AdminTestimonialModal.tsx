import { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import type { Product, Testimonial } from '../types/store';

interface AdminTestimonialModalProps {
  open: boolean;
  testimonial: Testimonial | null;
  products: Product[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: Partial<Testimonial>, existingId?: string) => Promise<void>;
}

export function AdminTestimonialModal({
  open,
  testimonial,
  products,
  saving,
  onClose,
  onSave,
}: AdminTestimonialModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerRole, setCustomerRole] = useState('');
  const [rating, setRating] = useState(5);
  const [productName, setProductName] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [comment, setComment] = useState('');
  const [featured, setFeatured] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (testimonial) {
      setCustomerName(testimonial.customerName);
      setCustomerRole(testimonial.customerRole);
      setRating(testimonial.rating);
      setProductName(testimonial.productName);
      setDate(testimonial.date || new Date().toISOString().slice(0, 10));
      setComment(testimonial.comment);
      setFeatured(testimonial.featured);
    } else {
      setCustomerName('');
      setCustomerRole('');
      setRating(5);
      setProductName(products[0]?.name || '');
      setDate(new Date().toISOString().slice(0, 10));
      setComment('');
      setFeatured(true);
    }
  }, [open, testimonial, products]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !comment.trim()) {
      setError('Nama pembeli dan isi testimoni wajib diisi.');
      return;
    }
    await onSave(
      {
        customerName: customerName.trim(),
        customerRole: customerRole.trim(),
        rating,
        productName: productName.trim(),
        date,
        comment: comment.trim(),
        featured,
      },
      testimonial?.id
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
        className="w-full max-w-lg max-h-[90vh] bg-white rounded-2xl border border-black/10 shadow-2xl flex flex-col overflow-hidden animate-fade-slide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-black/[0.08] flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-zinc-900">
            {testimonial ? 'Edit Testimoni' : 'Tambah Testimoni Pembeli'}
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

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Nama Pembeli *</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Dina Larasati"
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Profesi / Kota</label>
              <input
                type="text"
                value={customerRole}
                onChange={(e) => setCustomerRole(e.target.value)}
                placeholder="Contoh: Desainer, Jakarta"
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">Rating Bintang</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  className="p-1 rounded hover:bg-zinc-100 cursor-pointer"
                  aria-label={`Beri ${value} bintang`}
                >
                  <Star
                    className={`w-6 h-6 ${value <= rating ? 'fill-[#FF7B00] text-[#FF7B00]' : 'text-zinc-200'}`}
                    style={value <= rating ? { fill: 'var(--brand)', color: 'var(--brand)' } : undefined}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs text-zinc-500 font-mono tabular-nums">{rating}/5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Produk yang Dibeli</label>
              <input
                list="testimonial-products-list"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Nama produk"
                className="w-full px-3.5 py-2 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
              <datalist id="testimonial-products-list">
                {products.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700">Tanggal Ulasan</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">Isi Testimoni *</label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tulis pengalaman nyata pembeli..."
              className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand resize-y"
              required
            />
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 accent-[#FF7B00]"
            />
            <span>Tampilkan di Beranda (Pilihan Utama)</span>
          </label>
        </div>

        <div className="px-6 py-4 border-t border-black/[0.08] bg-zinc-50/70 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-zinc-700 bg-white border border-black/15 hover:bg-zinc-100 rounded-lg cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Menyimpan...' : testimonial ? 'Simpan Perubahan' : 'Tambahkan Testimoni'}
          </button>
        </div>
      </form>
    </div>
  );
}
