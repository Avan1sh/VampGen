import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Product } from '@/types/product';

const STORAGE_KEY = 'vampgen-wishlist';
/** Stable empty reference for the "signed in but not loaded yet" case. */
const EMPTY_ITEMS: Product[] = [];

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

/** Read the guest wishlist synchronously so hearts are filled on first paint. */
function readLocal(): Product[] {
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
  const { user } = useAuth();
  const qc = useQueryClient();
  const [local, dispatch] = useReducer(reducer, undefined, readLocal);

  const serverList = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.wishlist(),
    enabled: Boolean(user),
    staleTime: 10_000,
  });

  // Only mirror to localStorage while signed out.
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
    } catch {
      /* ignore quota / private-mode errors */
    }
  }, [local, user]);

  // Fold guest saves into the account once per sign-in. A wishlist is a set,
  // so the merge is a union and re-running it would be harmless anyway.
  const mergedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!user) {
      mergedFor.current = null;
      return;
    }
    if (mergedFor.current === user.id) return;
    mergedFor.current = user.id;

    const guestItems = readLocal();
    if (guestItems.length === 0) return;

    (async () => {
      try {
        const result = await api.mergeWishlist(guestItems.map((p) => p.id));
        localStorage.removeItem(STORAGE_KEY);
        dispatch({ type: 'CLEAR' });
        qc.setQueryData(['wishlist'], { items: result.items });
      } catch {
        mergedFor.current = null;
      }
    })();
  }, [user, qc]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ['wishlist'] });
  const onError = (e: Error) => toast.error(e.message);

  const save = useMutation({ mutationFn: api.addWishlistItem, onSuccess: invalidate, onError });
  const unsave = useMutation({
    mutationFn: api.removeWishlistItem,
    onSuccess: invalidate,
    onError,
  });

  const items = useMemo(
    () => (user ? (serverList.data?.items ?? EMPTY_ITEMS) : local),
    [user, serverList.data, local]
  );

  const value = useMemo<WishlistValue>(() => {
    const has = (id: string) => items.some((p) => p.id === id);

    return {
      items,
      count: items.length,
      has,
      toggle: (product) => {
        const exists = has(product.id);
        if (user) {
          if (exists) unsave.mutate(product.id);
          else save.mutate(product.id);
        } else {
          dispatch(exists ? { type: 'REMOVE', id: product.id } : { type: 'ADD', product });
        }
        toast.success(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      },
      remove: (id) => {
        if (user) unsave.mutate(id);
        else dispatch({ type: 'REMOVE', id });
      },
      clear: () => {
        if (user) items.forEach((p) => unsave.mutate(p.id));
        else dispatch({ type: 'CLEAR' });
      },
    };
  }, [items, user, save, unsave]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist(): WishlistValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within a WishlistProvider');
  return ctx;
}
