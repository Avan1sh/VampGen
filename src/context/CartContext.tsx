import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { CartItem, Product } from '@/types/product';

const STORAGE_KEY = 'vampgen-cart-v2';
/** Stable empty reference for the "signed in but not loaded yet" case. */
const EMPTY_ITEMS: CartItem[] = [];

interface CartState {
  items: CartItem[];
}

type CartAction =
  | { type: 'ADD'; item: CartItem }
  | { type: 'REMOVE'; key: string }
  | { type: 'SET_QTY'; key: string; quantity: number }
  | { type: 'CLEAR' };

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD': {
      const existing = state.items.find((i) => i.key === action.item.key);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.key === action.item.key ? { ...i, quantity: i.quantity + action.item.quantity } : i
          ),
        };
      }
      return { items: [...state.items, action.item] };
    }
    case 'REMOVE':
      return { items: state.items.filter((i) => i.key !== action.key) };
    case 'SET_QTY':
      return {
        items: state.items
          .map((i) => (i.key === action.key ? { ...i, quantity: action.quantity } : i))
          .filter((i) => i.quantity > 0),
      };
    case 'CLEAR':
      return { items: [] };
    default:
      return state;
  }
}

/** Read the guest cart synchronously so items are present on first paint. */
function readLocal(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

const init = (): CartState => ({ items: readLocal() });

export interface AddToCartOptions {
  size?: string;
  color?: string;
  quantity?: number;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  /** True while the signed-in shopper's cart is syncing with the server. */
  isSyncing: boolean;
  addItem: (product: Product, options?: AddToCartOptions) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [state, dispatch] = useReducer(reducer, undefined, init);

  // Signed-in shoppers read their cart from the server; guests stay local.
  const serverCart = useQuery({
    queryKey: ['cart'],
    queryFn: () => api.cart(),
    enabled: Boolean(user),
    staleTime: 10_000,
  });

  // Persist the guest cart only while signed out — once the cart lives on the
  // server, localStorage would be a stale second source of truth.
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      /* ignore quota / private-mode errors */
    }
  }, [state.items, user]);

  /**
   * On sign-in, fold whatever the guest collected into their account cart, then
   * drop the local copy. Guarded per user id so React's double-invoked effects
   * (and refetches of `me`) can't merge the same bag twice.
   */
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
        const result = await api.mergeCart(
          guestItems.map((i) => ({
            productId: i.productId,
            size: i.size ?? '',
            color: i.color ?? '',
            quantity: i.quantity,
          }))
        );
        localStorage.removeItem(STORAGE_KEY);
        dispatch({ type: 'CLEAR' });
        qc.setQueryData(['cart'], { items: result.items });
        if (result.merged > 0) toast.success('Your bag moved with you');
      } catch {
        // A failed merge must never block sign-in; the local bag stays put.
        mergedFor.current = null;
      }
    })();
  }, [user, qc]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ['cart'] });
  const onError = (e: Error) => toast.error(e.message);

  const add = useMutation({ mutationFn: api.addCartItem, onSuccess: invalidate, onError });
  const setQty = useMutation({
    mutationFn: api.setCartItemQuantity,
    onSuccess: invalidate,
    onError,
  });
  const clear = useMutation({ mutationFn: api.clearServerCart, onSuccess: invalidate, onError });

  // Memoised so the `?? EMPTY` fallback doesn't hand back a fresh array each
  // render and invalidate the context value below.
  const items = useMemo(
    () => (user ? (serverCart.data?.items ?? EMPTY_ITEMS) : state.items),
    [user, serverCart.data, state.items]
  );

  const value = useMemo<CartContextValue>(() => {
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    /** Server writes address a line by its variant, not the composite key. */
    const refFor = (key: string) => {
      const item = items.find((i) => i.key === key);
      if (item) {
        return { productId: item.productId, size: item.size ?? '', color: item.color ?? '' };
      }
      const [productId, size, color] = key.split('__');
      return { productId, size: size ?? '', color: color ?? '' };
    };

    return {
      items,
      totalItems,
      subtotal,
      isSyncing: Boolean(user) && (serverCart.isFetching || add.isPending || setQty.isPending),
      addItem: (product, options) => {
        const { size, color, quantity = 1 } = options ?? {};
        if (user) {
          add.mutate({ productId: product.id, size: size ?? '', color: color ?? '', quantity });
        } else {
          dispatch({
            type: 'ADD',
            item: {
              key: `${product.id}__${size ?? ''}__${color ?? ''}`,
              productId: product.id,
              name: product.name,
              price: product.price,
              image: product.images[0],
              size,
              color,
              quantity,
            },
          });
        }
        toast.success(`${product.name} added to your bag`);
      },
      removeItem: (key) => {
        if (user) setQty.mutate({ ...refFor(key), quantity: 0 });
        else dispatch({ type: 'REMOVE', key });
      },
      updateQuantity: (key, quantity) => {
        if (user) setQty.mutate({ ...refFor(key), quantity });
        else dispatch({ type: 'SET_QTY', key, quantity });
      },
      clearCart: () => {
        if (user) clear.mutate();
        else dispatch({ type: 'CLEAR' });
      },
    };
    // `add`/`setQty`/`clear` are stable mutation objects from React Query.
  }, [items, user, serverCart.isFetching, add, setQty, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
