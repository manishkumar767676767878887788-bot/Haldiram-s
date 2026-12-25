import React, { useMemo } from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import CatalogProductCard from '../components/CatalogProductCard';

export default function WishlistPage() {
  const { wishlist, products, navigate } = useStore();

  const savedProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id) && p.published),
    [products, wishlist],
  );

  return (
    <div className="min-h-[70vh] bg-[#FFFCF7]">
      <section className="bg-[#4A0A0C] py-12 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">
            Saved Favorites
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">My Wishlist</h1>
          <p className="mt-1 text-sm text-[#F5E8D5]/85">
            {savedProducts.length} saved item{savedProducts.length === 1 ? '' : 's'}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        {savedProducts.length === 0 ? (
          <div className="border border-dashed border-[#DFCBB2] bg-white px-6 py-16 text-center">
            <Heart className="mx-auto h-9 w-9 text-[#C9942A]" />
            <h2 className="mt-3 font-serif text-2xl font-semibold text-[#231916]">
              Your Wishlist is Empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6B574C]">
              Tap the heart icon on any savory, bakery item, beverage, ghee jar, or gift hamper to keep it saved for later.
            </p>
            <button
              type="button"
              onClick={() => navigate('products')}
              className="mt-6 inline-flex cursor-pointer items-center gap-2 bg-[#7A1215] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10]"
            >
              Browse Products <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {savedProducts.map((product) => (
              <CatalogProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
