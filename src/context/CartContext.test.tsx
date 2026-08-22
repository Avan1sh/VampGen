import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartProvider, useCart } from './CartContext';
import { AuthProvider } from './AuthContext';
import { api } from '@/lib/api';
import type { Product } from '@/types/product';

vi.mock('@/lib/api', () => ({
  api: {
    me: vi.fn(),
    cart: vi.fn(),
    addCartItem: vi.fn(),
    setCartItemQuantity: vi.fn(),
    clearServerCart: vi.fn(),
    mergeCart: vi.fn(),
  },
}));

const coat: Product = {
  id: 'midnight-velvet-coat',
  name: 'Midnight Velvet Coat',
  category: 'Outerwear',
  world: 'vampire-chic',
  price: 129.99,
  originalPrice: 179.99,
  images: ['/coat.jpg'],
  description: '',
  details: [],
  sizes: ['S', 'M', 'L'],
  colors: [{ name: 'Obsidian', hex: '#0a0a0a' }],
};

const corset: Product = { ...coat, id: 'shadow-silk-corset', name: 'Shadow Silk Corset', price: 79.99 };

const serverLine = (over: Partial<Record<string, unknown>> = {}) => ({
  key: 'midnight-velvet-coat__M__Obsidian',
  productId: 'midnight-velvet-coat',
  name: 'Midnight Velvet Coat',
  price: 129.99,
  image: '/coat.jpg',
  size: 'M',
  color: 'Obsidian',
  quantity: 1,
  stock: 10,
  ...over,
});

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return renderHook(() => useCart(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <AuthProvider>
          <CartProvider>{children}</CartProvider>
        </AuthProvider>
      </QueryClientProvider>
    ),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  // Default: signed out.
  vi.mocked(api.me).mockRejectedValue(new Error('Not authenticated'));
});

describe('CartContext — guest (localStorage)', () => {
  it('starts empty', () => {
    const { result } = setup();
    expect(result.current.items).toEqual([]);
    expect(result.current.totalItems).toBe(0);
    expect(result.current.subtotal).toBe(0);
  });

  it('adds an item with its chosen variant', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian' }));

    expect(result.current.items[0]).toMatchObject({
      productId: 'midnight-velvet-coat',
      size: 'M',
      color: 'Obsidian',
      quantity: 1,
    });
  });

  it('merges quantities when the same variant is added twice', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian' }));
    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian', quantity: 2 }));

    expect(result.current.items).toHaveLength(1);
    expect(result.current.totalItems).toBe(3);
  });

  it('keeps different sizes as separate lines', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M' }));
    act(() => result.current.addItem(coat, { size: 'L' }));
    expect(result.current.items).toHaveLength(2);
  });

  it('computes the subtotal from price times quantity', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M', quantity: 2 }));
    act(() => result.current.addItem(corset, { size: 'S' }));
    expect(result.current.subtotal).toBeCloseTo(339.97, 2);
  });

  it('drops a line when its quantity reaches zero', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M' }));
    act(() => result.current.updateQuantity(result.current.items[0].key, 0));
    expect(result.current.items).toHaveLength(0);
  });

  it('removes and clears items', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M' }));
    act(() => result.current.addItem(corset, { size: 'S' }));
    act(() => result.current.removeItem(result.current.items[0].key));
    expect(result.current.items).toHaveLength(1);
    act(() => result.current.clearCart());
    expect(result.current.items).toHaveLength(0);
  });

  it('persists the bag and restores it', () => {
    const first = setup();
    act(() => first.result.current.addItem(coat, { size: 'M', quantity: 2 }));
    first.unmount();

    const { result } = setup();
    expect(result.current.totalItems).toBe(2);
  });

  it('survives corrupted localStorage instead of crashing', () => {
    localStorage.setItem('vampgen-cart-v2', '{not valid json');
    const { result } = setup();
    expect(result.current.items).toEqual([]);
  });

  it('never calls the server while signed out', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M' }));
    expect(api.addCartItem).not.toHaveBeenCalled();
    expect(api.cart).not.toHaveBeenCalled();
  });
});

describe('CartContext — signed in (server-synced)', () => {
  const signedIn = { id: 'u1', email: 'a@b.co', name: 'Ada', role: 'CUSTOMER' };

  beforeEach(() => {
    vi.mocked(api.me).mockResolvedValue({ user: signedIn });
    vi.mocked(api.cart).mockResolvedValue({ items: [serverLine({ quantity: 3 })] });
    vi.mocked(api.mergeCart).mockResolvedValue({ items: [serverLine()], merged: 1, skipped: [] });
  });

  it('reads the cart from the server, not localStorage', async () => {
    localStorage.setItem(
      'vampgen-cart-v2',
      JSON.stringify([{ key: 'ghost__M__x', productId: 'ghost', name: 'Ghost', price: 1, image: '', quantity: 9 }])
    );

    const { result } = setup();
    // Wait for auth + the server cart to land, not merely for a non-empty bag:
    // the local bag is non-empty from the first render.
    await waitFor(() => expect(result.current.items[0]?.name).toBe('Midnight Velvet Coat'));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.totalItems).toBe(3); // server quantity wins
  });

  it('merges a guest bag into the account on sign-in, then clears local storage', async () => {
    localStorage.setItem(
      'vampgen-cart-v2',
      JSON.stringify([
        {
          key: 'midnight-velvet-coat__M__Obsidian',
          productId: 'midnight-velvet-coat',
          name: 'Midnight Velvet Coat',
          price: 129.99,
          image: '/coat.jpg',
          size: 'M',
          color: 'Obsidian',
          quantity: 2,
        },
      ])
    );

    setup();

    await waitFor(() => expect(api.mergeCart).toHaveBeenCalledTimes(1));
    expect(api.mergeCart).toHaveBeenCalledWith([
      { productId: 'midnight-velvet-coat', size: 'M', color: 'Obsidian', quantity: 2 },
    ]);
    await waitFor(() => expect(localStorage.getItem('vampgen-cart-v2')).toBeNull());
  });

  it('does not merge when the guest bag is empty', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(api.mergeCart).not.toHaveBeenCalled();
  });

  it('writes cart changes to the server instead of local state', async () => {
    vi.mocked(api.addCartItem).mockResolvedValue({ items: [serverLine({ quantity: 4 })] });
    const { result } = setup();
    await waitFor(() => expect(result.current.items[0]?.name).toBe('Midnight Velvet Coat'));

    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian' }));

    // React Query runs the mutation asynchronously and passes its own context
    // as a second argument, so assert on the payload argument alone.
    await waitFor(() => expect(api.addCartItem).toHaveBeenCalled());
    expect(vi.mocked(api.addCartItem).mock.calls[0][0]).toEqual({
      productId: 'midnight-velvet-coat',
      size: 'M',
      color: 'Obsidian',
      quantity: 1,
    });
  });

  it('sends quantity updates and removals as variant references', async () => {
    vi.mocked(api.setCartItemQuantity).mockResolvedValue({ items: [] });
    const { result } = setup();
    await waitFor(() => expect(result.current.items[0]?.name).toBe('Midnight Velvet Coat'));

    const payloads = () => vi.mocked(api.setCartItemQuantity).mock.calls.map((c) => c[0]);

    act(() => result.current.updateQuantity('midnight-velvet-coat__M__Obsidian', 5));
    await waitFor(() => expect(payloads()).toHaveLength(1));
    expect(payloads()[0]).toEqual({
      productId: 'midnight-velvet-coat',
      size: 'M',
      color: 'Obsidian',
      quantity: 5,
    });

    // Removing is the same call with quantity 0.
    act(() => result.current.removeItem('midnight-velvet-coat__M__Obsidian'));
    await waitFor(() => expect(payloads()).toHaveLength(2));
    expect(payloads()[1]).toEqual({
      productId: 'midnight-velvet-coat',
      size: 'M',
      color: 'Obsidian',
      quantity: 0,
    });
  });
});
