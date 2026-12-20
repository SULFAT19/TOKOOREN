import { useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import type { Testimonial } from '../types/store';
import { TestimonialCard } from './TestimonialCard';

interface TestimonialsPageProps {
  storeName: string;
  testimonials: Testimonial[];
}

export function TestimonialsPage({ storeName, testimonials }: TestimonialsPageProps) {
  const [minRating, setMinRating] = useState<number>(0);

  const stats = useMemo(() => {
    const total = testimonials.length;
    if (total === 0) return { avg: '0.0', total: 0, fiveStarPct: 0 };
    const sum = testimonials.reduce((acc, t) => acc + t.rating, 0);
    const fiveCount = testimonials.filter((t) => t.rating === 5).length;
    return {
      avg: (sum / total).toFixed(1),
      total,
      fiveStarPct: Math.round((fiveCount / total) * 100),
    };
  }, [testimonials]);

  const filtered = useMemo(
    () => (minRating > 0 ? testimonials.filter((t) => t.rating >= minRating) : testimonials),
    [testimonials, minRating]
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-8 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-black/[0.08] pb-8">
        <div className="lg:col-span-7 space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold text-zinc-900 tracking-tight text-balance">
            Testimoni Pembeli {storeName}
          </h1>
          <p className="text-base text-zinc-600 max-w-xl">
            Ulasan pelanggan yang dikelola langsung oleh admin untuk membantu Anda berbelanja dengan lebih tenang.
          </p>
        </div>

        <div className="lg:col-span-5 grid grid-cols-3 gap-4 pt-2 lg:pt-0">
          <div>
            <div className="flex items-center gap-1 text-2xl font-bold text-zinc-900 font-mono tabular-nums">
              <span>{stats.avg}</span>
              <Star className="w-5 h-5" style={{ fill: 'var(--brand)', color: 'var(--brand)' }} />
            </div>
            <div className="text-xs text-zinc-500 mt-0.5">Rata-rata rating</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-zinc-900 font-mono tabular-nums">{stats.total}</div>
            <div className="text-xs text-zinc-500 mt-0.5">Total ulasan</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-zinc-900 font-mono tabular-nums">{stats.fiveStarPct}%</div>
            <div className="text-xs text-zinc-500 mt-0.5">Rating 5 bintang</div>
          </div>
        </div>
      </div>

      {/* Rating Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { label: 'Semua Rating', value: 0 },
          { label: '5 Bintang', value: 5 },
          { label: '4+ Bintang', value: 4 },
        ].map((opt) => {
          const active = minRating === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setMinRating(opt.value)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-brand text-brand-contrast'
                  : 'bg-white border border-black/10 text-zinc-700 hover:border-black/25'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-black/[0.07] text-sm text-zinc-500">
          Belum ada testimoni untuk filter yang dipilih.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((t) => (
            <TestimonialCard key={t.id} testimonial={t} />
          ))}
        </div>
      )}
    </div>
  );
}
