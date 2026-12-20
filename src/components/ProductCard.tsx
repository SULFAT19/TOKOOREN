import { Plus } from 'lucide-react';
import { formatRupiah } from '../lib/format';
import type { Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, onSelect, onAddToCart }: ProductCardProps) {
  const outOfStock = product.stock <= 0;
  const hasDiscount = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);

  return (
    <article className="group flex flex-col h-full bg-white rounded-xl border border-black/[0.07] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="block w-full aspect-[4/3] bg-[#F3F2EF] overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        aria-label={`Lihat detail ${product.name}`}
      >
        <SafeImage
          src={product.imageUrl}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </button>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span className="truncate">{product.category}</span>
          {(product.label || outOfStock) && (
            <>
              <span aria-hidden="true">·</span>
              <span className={`font-medium shrink-0 ${outOfStock ? 'text-red-600' : 'text-brand'}`}>
                {outOfStock ? 'Stok habis' : product.label}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1.5 text-left text-base font-semibold text-zinc-900 leading-snug hover:text-brand transition-colors cursor-pointer line-clamp-2"
        >
          {product.name}
        </button>

        <div className="mt-auto pt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-zinc-900 tabular-nums font-mono">
              {formatRupiah(product.price)}
            </div>
            {hasDiscount && product.compareAtPrice && (
              <div className="text-xs text-zinc-400 line-through tabular-nums font-mono">
                {formatRupiah(product.compareAtPrice)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed min-h-[36px]"
            aria-label={`Tambah ${product.name} ke keranjang`}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>{outOfStock ? 'Habis' : 'Tambah'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
