import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatPrice } from '@/types/product';

export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const navigate = useNavigate();

  // debounce the query
  useEffect(() => {
    const t = setTimeout(() => setDebounced(term.trim()), 250);
    return () => clearTimeout(t);
  }, [term]);

  // Clear the query as part of closing, rather than reacting to `open` after
  // the fact — every close path runs through here.
  const close = useCallback(() => {
    setTerm('');
    setDebounced('');
    onClose();
  }, [onClose]);

  // escape to close + lock scroll
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, close]);

  const { data: results, isFetching } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => api.products({ search: debounced }),
    enabled: open && debounced.length >= 2,
  });

  const go = (slug: string) => {
    close();
    navigate(`/product/${slug}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl"
          onClick={close}
        >
          <div className="max-w-2xl mx-auto pt-28 px-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-white/15 pb-4">
              <Search className="w-5 h-5 text-mist" />
              <input
                autoFocus
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search the darkness…"
                className="flex-1 bg-transparent font-cinzel text-2xl text-ghost placeholder:text-smoke focus:outline-none"
              />
              <button onClick={close} aria-label="Close search" className="text-mist hover:text-ghost transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* data-lenis-prevent: let the wheel scroll these results rather
                than the page behind the overlay. */}
            <div data-lenis-prevent className="mt-6 max-h-[60vh] overflow-y-auto">
              {debounced.length < 2 ? (
                <p className="font-inter text-sm text-smoke text-center py-10">Type at least 2 characters…</p>
              ) : isFetching ? (
                <p className="font-inter text-sm text-mist text-center py-10">Searching…</p>
              ) : results && results.length > 0 ? (
                <div className="space-y-2">
                  {results.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => go(p.id)}
                      className="w-full flex items-center gap-4 p-3 rounded-lg hover:bg-white/5 transition-colors text-left"
                    >
                      <img src={p.images[0]} alt={p.name} className="w-14 h-16 object-cover rounded shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-inter text-sm text-ghost truncate">{p.name}</p>
                        <p className="font-inter text-xs text-ember uppercase tracking-wider">{p.category}</p>
                      </div>
                      <span className="font-inter text-sm text-ghost tabular-nums">{formatPrice(p.price)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="font-inter text-sm text-mist text-center py-10">
                  No pieces found for &ldquo;{debounced}&rdquo;.
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
