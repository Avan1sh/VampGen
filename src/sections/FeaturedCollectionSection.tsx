import { useRef } from 'react';
import { Link } from 'react-router';
import { motion, useInView } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { featuredProducts } from '@/data/products';
import { formatPrice, type Product } from '@/types/product';
import ResponsiveImage from '@/components/ResponsiveImage';

/** Scales down to 2rem on a 375px phone instead of bottoming out at 3rem. */
const HEADING_SIZE = 'clamp(2rem, 8vw, 7rem)';

const headingVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
  },
};

const slideFromRight = {
  hidden: { opacity: 0, x: 100 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
  },
};

const cardContainerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 60 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
  },
};

export default function FeaturedCollectionSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-100px' });

  // Asymmetric layout: large, [standard, standard], [standard, standard], large
  const [a, b, c, d, e, f] = featuredProducts.slice(0, 6);

  return (
    <section id="featured" className="bg-void py-12 sm:py-20 lg:py-32" ref={sectionRef}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <motion.div
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          className="mb-8 sm:mb-12 lg:mb-16 overflow-hidden"
        >
          <motion.h2
            variants={headingVariants}
            className="font-cinzel text-ghost"
            style={{ fontSize: HEADING_SIZE, fontWeight: 400, letterSpacing: '0.05em' }}
          >
            FEATURED
          </motion.h2>
          <div className="flex items-center gap-0">
            <motion.h2
              variants={slideFromRight}
              className="font-cinzel text-ghost"
              style={{ fontSize: HEADING_SIZE, fontWeight: 400, letterSpacing: '0.05em' }}
            >
              COLLECTION
            </motion.h2>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={isInView ? { scaleX: 1 } : { scaleX: 0 }}
              transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="h-px bg-blood/30 flex-1 ml-6 origin-left"
            />
          </div>
        </motion.div>

        {/*
          One grid, two personalities: an even 2-up on phones so a product is a
          glanceable tile, and the asymmetric editorial layout from `lg` up,
          where the two feature pieces span half the row.
        */}
        <motion.div
          variants={cardContainerVariants}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6"
        >
          <ProductCard product={a} large className="lg:col-span-2" />
          <ProductCard product={b} />
          <ProductCard product={c} />
          <ProductCard product={d} />
          <ProductCard product={e} />
          <ProductCard product={f} large className="lg:col-span-2" />
        </motion.div>
      </div>
    </section>
  );
}

function ProductCard({
  product,
  large = false,
  className = '',
}: {
  product: Product;
  large?: boolean;
  className?: string;
}) {
  const { addItem } = useCart();
  const defaultSize = product.sizes.includes('M') ? 'M' : product.sizes[0];

  return (
    <motion.div
      variants={cardVariants}
      className={`group relative flex flex-col bg-crypt border border-white/5 rounded-lg overflow-hidden ${className}`}
    >
      {/* Stretched link for navigation */}
      <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`} className="absolute inset-0 z-10" />

      {/* Image — flex-1 so it absorbs any extra card height instead of leaving
          empty background. On phones every card is the same short tile; the
          `large` pieces only tower from `lg` up. */}
      <div
        className={`relative flex-1 overflow-hidden ${large
            ? 'min-h-[16rem] sm:min-h-[22rem] lg:min-h-[28rem]'
            : 'min-h-[12rem] sm:min-h-[16rem] lg:min-h-[20rem]'
          }`}
      >
        {/* Absolutely positioned so the image never contributes its intrinsic
            aspect ratio to layout — otherwise `h-full` goes indefinite and the
            natural image height, not `min-h`, decides the grid row size. */}
        <ResponsiveImage
          src={product.images[0]}
          alt={product.name}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-gothic group-hover:scale-105"
          sizes={large ? '(min-width: 1024px) 596px, 50vw' : '(min-width: 1024px) 286px, 50vw'}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-crypt via-transparent to-transparent" />
      </div>

      {/* Product Info */}
      <div className="relative p-3 sm:p-4 lg:p-5">
        <span className="font-inter text-[10px] sm:text-xs uppercase tracking-[0.2em] text-ember">
          {product.category}
        </span>

        <h3
          className={`font-inter font-semibold text-ghost mt-1 sm:mt-2 text-sm sm:text-lg ${large ? 'lg:text-2xl' : 'lg:text-xl'
            }`}
        >
          {product.name}
        </h3>

        <div className="mt-2 w-8 h-px bg-blood group-hover:w-16 transition-all duration-500 ease-gothic" />

        <div className="mt-2 sm:mt-3 flex items-center gap-2 sm:gap-3 flex-wrap">
          <span className="font-inter text-sm sm:text-lg text-white/90 font-bold">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className="font-inter text-xs sm:text-lg text-white/30 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Left off the compact phone tiles. From lg up it reveals on hover, or
            stays visible on large touch screens, which cannot hover. */}
        <div className="hidden lg:block mt-3 can-hover:opacity-0 can-hover:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 ease-gothic">
          <button
            onClick={() => addItem(product, { size: defaultSize, color: product.colors[0]?.name })}
            className="relative z-20 bg-blood text-white rounded-full px-5 py-1.5 text-sm font-inter hover:bg-dark-blood transition-colors duration-300"
          >
            Add to Bag
          </button>
        </div>
      </div>
    </motion.div>
  );
}
