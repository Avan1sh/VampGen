import { useEffect } from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { useWishlist } from '@/context/WishlistContext';

export default function WishlistPage() {
  const { items, count, clear } = useWishlist();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <section className="relative min-h-screen bg-void pt-32 pb-24 px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10"
        >
          <h1
            className="font-cinzel text-ghost"
            style={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)', letterSpacing: '0.05em' }}
          >
            WISHLIST
          </h1>
          <div className="mt-3 flex items-center gap-4">
            <div className="h-px w-16 bg-blood/50" />
            <span className="font-inter text-xs uppercase tracking-[0.3em] text-mist">
              {count} {count === 1 ? 'piece' : 'pieces'}
            </span>
          </div>
        </motion.div>

        {count === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center justify-center text-center py-24"
          >
            <div className="w-20 h-20 rounded-full border border-white/10 flex items-center justify-center mb-8">
              <Heart className="w-8 h-8 text-smoke" />
            </div>
            <h2 className="font-cinzel text-3xl text-ghost mb-3">Nothing saved yet</h2>
            <p className="font-inter text-sm text-mist max-w-sm mb-8">
              Tap the heart on any piece to keep it here for later.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 border border-blood/40 text-ember px-8 py-3 rounded-full text-xs font-inter uppercase tracking-[0.15em] hover:bg-blood hover:text-white hover:border-blood hover:shadow-[0_0_25px_rgba(220,38,38,0.4)] transition-all duration-400"
            >
              Explore the Collection
            </Link>
          </motion.div>
        ) : (
          <>
            <div className="flex justify-end mb-6">
              <button
                onClick={clear}
                className="font-inter text-xs uppercase tracking-[0.15em] text-smoke hover:text-blood transition-colors"
              >
                Clear all
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
