import { ArrowRight } from 'lucide-react';
import type { Product, StorePage, StoreSettings, Testimonial } from '../types/store';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';
import { TestimonialCard } from './TestimonialCard';

interface StorefrontHomeProps {
  settings: StoreSettings;
  products: Product[];
  testimonials: Testimonial[];
  onNavigate: (page: StorePage) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function StorefrontHome({
  settings,
  products,
  testimonials,
  onNavigate,
  onSelectProduct,
  onAddToCart,
}: StorefrontHomeProps) {
  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);

  const featuredTestimonials = testimonials.filter((t) => t.featured).slice(0, 3);
  const displayTestimonials = featuredTestimonials.length > 0 ? featuredTestimonials : testimonials.slice(0, 3);

  const go = (page: StorePage) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* Section 1: Storefront Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <h1 className="text-[clamp(2.2rem,4vw,3.4rem)] font-bold text-zinc-900 leading-[1.08] tracking-tight text-balance">
              {settings.heroTitle}
            </h1>
            <p className="text-base text-zinc-600 leading-relaxed max-w-md">
              {settings.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => go('produk')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
              >
                <span>{settings.heroCtaText || 'Jelajahi Produk'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => go('testimoni')}
                className="px-2 py-2 text-sm font-semibold text-zinc-700 hover:text-brand transition-colors underline underline-offset-4 decoration-black/20 hover:decoration-brand whitespace-nowrap shrink-0 cursor-pointer"
              >
                {settings.heroSecondaryCtaText || 'Lihat Testimoni'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full aspect-[16/10] lg:h-full lg:min-h-[420px] rounded-2xl overflow-hidden bg-[#F3F2EF] border border-black/[0.06]">
              <SafeImage
                src={settings.heroImageUrl}
                alt={settings.storeName}
                fallbackLabel={settings.storeName}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Collection Grid */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.07] pb-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
              Koleksi Pilihan
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Produk unggulan yang paling banyak dipilih pelanggan {settings.storeName}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => go('produk')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 hover:text-brand transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Lihat semua produk</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {displayProducts.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-black/[0.07] text-sm text-zinc-500">
            Katalog produk sedang diperbarui oleh administrator.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {displayProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={onSelectProduct}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 3: About / Value Props */}
      <section className="bg-white border-y border-black/[0.07]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-12">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight text-balance">
              {settings.aboutTitle}
            </h2>
            <p className="mt-3 text-base text-zinc-600 leading-relaxed">
              {settings.aboutDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4 border-t border-black/[0.06]">
            {settings.highlights.map((item, idx) => (
              <div key={idx} className="space-y-2.5">
                <div className="text-xs font-mono font-semibold text-brand tabular-nums">
                  0{idx + 1}.
                </div>
                <h3 className="text-lg font-semibold text-zinc-900">{item.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Curated Testimonials Preview */}
      {displayTestimonials.length > 0 && (
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.07] pb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
                Cerita Pembeli
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">
                Pengalaman asli pelanggan yang telah berbelanja di {settings.storeName}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => go('testimoni')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 hover:text-brand transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Baca semua testimoni</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayTestimonials.map((t) => (
              <TestimonialCard key={t.id} testimonial={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
