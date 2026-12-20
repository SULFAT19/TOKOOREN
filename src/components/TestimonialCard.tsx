import { Star } from 'lucide-react';
import { formatDateId } from '../lib/format';
import type { Testimonial } from '../types/store';

interface TestimonialCardProps {
  testimonial: Testimonial;
}

export function TestimonialCard({ testimonial }: TestimonialCardProps) {
  const safeRating = Math.min(5, Math.max(1, Math.round(testimonial.rating || 5)));

  return (
    <article className="flex flex-col h-full bg-white rounded-xl border border-black/[0.07] p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-0.5" aria-label={`Rating ${safeRating} dari 5 bintang`}>
          {Array.from({ length: 5 }).map((_, idx) => (
            <Star
              key={idx}
              className={`w-4 h-4 ${idx < safeRating ? 'fill-[#FF7B00] text-[#FF7B00]' : 'text-zinc-200'}`}
              style={idx < safeRating ? { fill: 'var(--brand)', color: 'var(--brand)' } : undefined}
            />
          ))}
        </div>
        <span className="text-xs text-zinc-400 tabular-nums">{formatDateId(testimonial.date)}</span>
      </div>

      <blockquote className="mt-4 text-sm text-zinc-700 leading-relaxed flex-1">
        “{testimonial.comment}”
      </blockquote>

      <div className="mt-6 pt-4 border-t border-black/[0.06] space-y-0.5">
        <div className="text-sm font-semibold text-zinc-900">{testimonial.customerName}</div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
          {testimonial.customerRole && <span>{testimonial.customerRole}</span>}
          {testimonial.customerRole && testimonial.productName && <span aria-hidden="true">·</span>}
          {testimonial.productName && <span className="text-zinc-600">{testimonial.productName}</span>}
        </div>
      </div>
    </article>
  );
}
