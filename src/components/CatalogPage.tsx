import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogPageProps {
  products: Product[];
  categories: string[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

type SortOption = 'terbaru' | 'harga_naik' | 'harga_turun' | 'nama';

export function CatalogPage({
  products,
  categories,
  onSelectProduct,
  onAddToCart,
}: CatalogPageProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [sortBy, setSortBy] = useState<SortOption>('terbaru');

  const allCategories = useMemo(() => {
    const unique = new Set<string>(['Semua', ...categories]);
    products.forEach((p) => {
      if (p.category) unique.add(p.category);
    });
    return Array.from(unique);
  }, [categories, products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (sortBy === 'harga_naik') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'harga_turun') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'nama') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'id'));
    }
    return list;
  }, [products, query, selectedCategory, sortBy]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.08] pb-6">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Katalog Produk</h1>
          <p className="mt-1.5 text-sm text-zinc-600 tabular-nums">
            Menampilkan {filtered.length} dari {products.length} produk tersedia.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari produk..."
              className="w-full pl-10 pr-9 py-2 text-sm bg-white border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-900 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3.5 py-2 text-sm bg-white border border-black/15 rounded-lg focus:outline-none focus:border-brand"
            aria-label="Urutkan produk"
          >
            <option value="terbaru">Terbaru</option>
            <option value="harga_naik">Harga Terendah</option>
            <option value="harga_turun">Harga Tertinggi</option>
            <option value="nama">Nama (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Interactive Category Segmented Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {allCategories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-brand text-brand-contrast'
                  : 'bg-white border border-black/10 text-zinc-700 hover:border-black/25'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-black/[0.07] space-y-3">
          <p className="text-base font-semibold text-zinc-900">Produk tidak ditemukan</p>
          <p className="text-sm text-zinc-500">Coba gunakan kata kunci lain atau pilih kategori Semua.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('Semua');
            }}
            className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}
