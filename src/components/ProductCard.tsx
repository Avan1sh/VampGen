import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { StarRating } from '@/components/StarRating';
import { formatPrice, discountPercent, type Product } from '@/types/product';
import ResponsiveImage from '@/components/ResponsiveImage';

/**
 * Reusable product grid card. A stretched-link overlay navigates to the PDP,
 * while the wishlist heart and "Add to Bag" button stay independently clickable.
 */
export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const wished = has(product.id);
  const discount = discountPercent(product.price, product.originalPrice);
  const defaultSize = product.sizes.includes('M') ? 'M' : product.sizes[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, delay: (index % 4) * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="group relative bg-crypt border border-white/5 rounded-lg overflow-hidden"
    >
      {/* Stretched link covers the card for navigation */}
      <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`} className="absolute inset-0 z-10" />

      {/* Wishlist heart */}
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle(product);
        }}
        aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
        className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white/70 hover:text-blood transition-colors"
      >
        <Heart className={`w-4 h-4 transition-colors ${wished ? 'fill-blood text-blood' : ''}`} />
      </button>

      <div className="relative overflow-hidden">
        <ResponsiveImage
          src={product.images[0]}
          alt={product.name}
          className="w-full h-72 lg:h-80 object-cover transition-transform duration-700 ease-gothic group-hover:scale-105"
          sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-crypt via-transparent to-transparent" />
        {product.badge && (
          <span className="absolute top-3 left-3 bg-blood/90 text-white text-[10px] font-inter uppercase tracking-[0.15em] px-2.5 py-1 rounded-full">
            {product.badge}
          </span>
        )}
      </div>

      <div className="relative p-5">
        <span className="font-inter text-[10px] uppercase tracking-[0.2em] text-ember">
          {product.category}
        </span>
        <h3 className="font-inter font-semibold text-ghost mt-1 text-lg">{product.name}</h3>

        {product.rating && product.rating.count > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <StarRating value={product.rating.average} size="sm" />
            <span className="font-inter text-xs text-smoke tabular-nums">({product.rating.count})</span>
          </div>
        )}

        <div className="mt-2 w-8 h-px bg-blood group-hover:w-16 transition-all duration-500 ease-gothic" />

        <div className="mt-3 flex items-center gap-3">
          <span className="font-inter text-lg text-white/90 font-bold">{formatPrice(product.price)}</span>
          {product.originalPrice && (
            <span className="font-inter text-sm text-white/30 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
          {discount && <span className="font-inter text-xs uppercase tracking-[0.1em] text-ember">-{discount}%</span>}
        </div>

        <button
          onClick={() => addItem(product, { size: defaultSize, color: product.colors[0]?.name })}
          className="relative z-20 mt-4 w-full can-hover:opacity-0 can-hover:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0 transition-all duration-500 ease-gothic bg-blood text-white rounded-full py-2.5 text-sm font-inter hover:bg-dark-blood"
        >
          Add to Bag
        </button>
      </div>
    </motion.div>
  );
}
