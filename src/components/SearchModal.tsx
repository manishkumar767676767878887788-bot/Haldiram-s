import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../types';
import { SafeImage } from './SafeImage';

export function SearchModal() {
  const { isSearchOpen, setIsSearchOpen, products, openProductModal } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isSearchOpen) {
      setQuery('');
      return;
    }
    window.setTimeout(() => inputRef.current?.focus(), 40);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isSearchOpen, setIsSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.ingredients.some((i) => i.toLowerCase().includes(q)),
    );
  }, [query, products]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-[#231916]/60 backdrop-blur-[2px]" onClick={() => setIsSearchOpen(false)} />
      <div className="animate-modal-in relative z-10 w-full max-w-2xl rounded-xl bg-[#FFFCF7] border border-[#E5D7BF] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 bg-white border-b border-[#E5D7BF]">
          <Search className="h-5 w-5 text-[#7A1215]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products across all collections..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
          <button type="button" onClick={() => setIsSearchOpen(false)} className="p-1 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setIsSearchOpen(false); openProductModal(p); }}
              className="flex items-center gap-3 rounded-lg p-2 text-left hover:bg-white border border-transparent hover:border-[#E5D7BF] cursor-pointer"
            >
              <div className="h-14 w-16 shrink-0 rounded overflow-hidden bg-[#FAF5EC]">
                <SafeImage src={p.images[0] ?? ''} alt={p.name} className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#8C6414]">{p.subcategory}</p>
                <p className="text-xs font-semibold text-[#231916] truncate">{p.name}</p>
                <p className="text-xs text-[#6D5C55] tabular-nums">From {formatINR(p.variants[0]?.price ?? 0)}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
