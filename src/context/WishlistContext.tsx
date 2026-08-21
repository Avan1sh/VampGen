import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { toast } from 'sonner';
import type { Product } from '@/types/product';

const STORAGE_KEY = 'vampgen-wishlist';

type Action =
  | { type: 'ADD'; product: Product }
  | { type: 'REMOVE'; id: string }
  | { type: 'CLEAR' };

function reducer(items: Product[], action: Action): Product[] {
  switch (action.type) {
    case 'ADD':
      return items.some((p) => p.id === action.product.id) ? items : [...items, action.product];
    case 'REMOVE':
      return items.filter((p) => p.id !== action.id);
    case 'CLEAR':
      return [];
    default:
      return items;
  }
}

function init(): Product[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
}

interface WishlistValue {
  items: Product[];
  count: number;
  has: (id: string) => boolean;
  toggle: (product: Product) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const WishlistContext = createContext<WishlistValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, dispatch] = useReducer(reducer, undefined, init);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items]);

  const value = useMemo<WishlistValue>(
    () => ({
      items,
      count: items.length,
      has: (id) => items.some((p) => p.id === id),
      toggle: (product) => {
        const exists = items.some((p) => p.id === product.id);
        dispatch(exists ? { type: 'REMOVE', id: product.id } : { type: 'ADD', product });
        toast.success(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      },
      remove: (id) => dispatch({ type: 'REMOVE', id }),
      clear: () => dispatch({ type: 'CLEAR' }),
    }),
    [items]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist(): WishlistValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within a WishlistProvider');
  return ctx;
}
