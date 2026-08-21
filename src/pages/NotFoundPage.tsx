import { useEffect } from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';

export default function NotFoundPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <section className="relative min-h-screen bg-void flex flex-col items-center justify-center text-center px-6 overflow-hidden">
      <div className="vignette absolute inset-0" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10"
      >
        <h1
          className="font-cinzel text-white/10 select-none leading-none"
          style={{ fontSize: 'clamp(6rem, 22vw, 15rem)' }}
        >
          404
        </h1>
        <p className="font-cinzel text-2xl lg:text-3xl text-ghost -mt-2">Lost in the dark</p>
        <p className="mt-4 font-inter text-sm text-mist max-w-sm mx-auto leading-relaxed">
          This page has vanished into the fog — perhaps it never existed at all.
        </p>
        <div className="mt-8 flex flex-wrap gap-4 justify-center">
          <Link
            to="/"
            className="border border-blood/40 text-ember px-8 py-3 rounded-full text-xs font-inter uppercase tracking-[0.15em] hover:bg-blood hover:text-white hover:border-blood hover:shadow-[0_0_25px_rgba(220,38,38,0.4)] transition-all duration-400"
          >
            Return home
          </Link>
          <Link
            to="/shop"
            className="border border-white/15 text-mist px-8 py-3 rounded-full text-xs font-inter uppercase tracking-[0.15em] hover:border-white/40 hover:text-ghost transition-all duration-300"
          >
            Shop the collection
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
