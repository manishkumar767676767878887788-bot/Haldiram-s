import { useState } from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { CatalogProduct, formatINR, getDiscountPercent } from '../types';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

interface CatalogProductCardProps {
  product: CatalogProduct;
}

export function CatalogProductCard({ product }: CatalogProductCardProps) {
  const { addToCart, openProductModal, toggleWishlist, isInWishlist, getRatingStats } = useStore();
  const [variantIdx, setVariantIdx] = useState(0);

  const variant = product.variants[variantIdx] ?? product.variants[0];
  const discount = getDiscountPercent(variant.mrp, variant.price);
  const wished = isInWishlist(product.id);
  const rating = getRatingStats(product.id);
  const outOfStock = variant.stock <= 0;

  return (
    <article className="group flex flex-col bg-white border border-[#E5D7BF]/90 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-18px_rgba(74,10,12,0.2)] hover:border-[#C9942A]/70">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF5EC]">
        <button
          type="button"
          onClick={() => openProductModal(product)}
          className="h-full w-full block cursor-pointer"
          aria-label={`View details for ${product.name}`}
        >
          <SafeImage
            src={product.images[0] ?? ''}
            alt={product.name}
            objectPosition={product.imagePosition ?? '50% 50%'}
            className="h-full w-full group-hover:scale-[1.04]"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 border border-[#E5D7BF] text-[#453732] hover:text-[#7A1215] shadow-sm cursor-pointer"
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-[#7A1215] text-[#7A1215]' : ''}`} />
        </button>

        {outOfStock && (
          <div className="pointer-events-none absolute inset-0 bg-[#231916]/50 flex items-center justify-center">
            <span className="rounded bg-[#231916]/90 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FFF8EC]">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6D5C55] mb-1.5">
          <span className="truncate">
            {product.subcategory}
            {product.isBestSeller ? (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-[#8C6414] font-medium">Best Seller</span>
              </>
            ) : product.isNewArrival ? (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-[#7A1215] font-medium">New</span>
              </>
            ) : null}
          </span>
          <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center border border-emerald-700" title="Vegetarian">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" />
          </span>
        </div>

        <button
          type="button"
          onClick={() => openProductModal(product)}
          className="text-left cursor-pointer group/t"
        >
          <h3 className="font-display text-lg font-semibold text-[#231916] leading-snug group-hover/t:text-[#7A1215] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="mt-1.5 text-sm text-[#6D5C55] line-clamp-2 flex-1 leading-relaxed">
          {product.shortDescription}
        </p>

        {/* Genuine Rating */}
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#6D5C55]">
          <Star
            className={`h-3.5 w-3.5 ${
              rating.count > 0 ? 'fill-[#C9942A] text-[#C9942A]' : 'text-[#D6C7B0]'
            }`}
          />
          {rating.count > 0 ? (
            <span className="tabular-nums">
              <strong className="font-semibold text-[#231916]">{rating.avg.toFixed(1)}</strong> · {rating.count} {rating.count === 1 ? 'review' : 'reviews'}
            </span>
          ) : (
            <span className="text-[#8E7D75]">No ratings yet</span>
          )}
          <span className="ml-auto text-[11px] tabular-nums">
            {outOfStock ? 'Out of stock' : variant.stock <= 10 ? `${variant.stock} left` : 'In stock'}
          </span>
        </div>

        {/* Variants & Price */}
        <div className="mt-4 pt-4 border-t border-[#F1E8D8] space-y-3">
          {product.variants.length > 1 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#6D5C55]">Pack Size</span>
              <select
                aria-label={`Select pack size for ${product.name}`}
                value={variantIdx}
                onChange={(e) => setVariantIdx(Number(e.target.value))}
                className="rounded border border-[#E5D7BF] bg-[#FAF5EC] px-2.5 py-1 text-xs font-medium text-[#231916] cursor-pointer"
              >
                {product.variants.map((v, i) => (
                  <option key={v.label} value={i}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs text-[#6D5C55]">
              <span>Pack Size</span>
              <span className="font-medium text-[#231916]">{variant.label}</span>
            </div>
          )}

          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-lg font-semibold text-[#231916] tabular-nums">
                {formatINR(variant.price)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-xs text-[#8E7D75] line-through tabular-nums">
                    {formatINR(variant.mrp)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-800 tabular-nums">
                    {discount}% off
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => openProductModal(product)}
              className="text-xs font-semibold text-[#7A1215] hover:underline whitespace-nowrap cursor-pointer"
            >
              Details
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, variant, 1)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#7A1215] px-3 py-2 text-xs font-semibold text-[#7A1215] hover:bg-[#FBF1F1] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add to Cart
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, variant, 1, undefined, true)}
              className="inline-flex items-center justify-center rounded-md bg-[#7A1215] px-3 py-2 text-xs font-semibold text-[#FFF8EC] hover:bg-[#630E11] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default CatalogProductCard;
