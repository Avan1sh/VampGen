import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { CartProvider, useCart } from './CartContext';
import type { Product } from '@/types/product';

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

const setup = () =>
  renderHook(() => useCart(), {
    wrapper: ({ children }) => <CartProvider>{children}</CartProvider>,
  });

describe('CartContext', () => {
  it('starts empty', () => {
    const { result } = setup();
    expect(result.current.items).toEqual([]);
    expect(result.current.totalItems).toBe(0);
    expect(result.current.subtotal).toBe(0);
  });

  it('adds an item with its chosen variant', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian' }));

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toMatchObject({
      productId: 'midnight-velvet-coat',
      size: 'M',
      color: 'Obsidian',
      quantity: 1,
      price: 129.99,
    });
  });

  it('merges quantities when the same variant is added twice', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian' }));
    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian', quantity: 2 }));

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].quantity).toBe(3);
    expect(result.current.totalItems).toBe(3);
  });

  it('keeps different sizes of the same product as separate lines', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M', color: 'Obsidian' }));
    act(() => result.current.addItem(coat, { size: 'L', color: 'Obsidian' }));

    expect(result.current.items).toHaveLength(2);
    expect(result.current.totalItems).toBe(2);
  });

  it('computes the subtotal from price times quantity', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M', quantity: 2 })); // 259.98
    act(() => result.current.addItem(corset, { size: 'S' })); // 79.99

    expect(result.current.subtotal).toBeCloseTo(339.97, 2);
    expect(result.current.totalItems).toBe(3);
  });

  it('updates the quantity of a line', () => {
    const { result } = setup();
    act(() => result.current.addItem(coat, { size: 'M' }));
    const key = result.current.items[0].key;
    act(() => result.current.updateQuantity(key, 5));

    expect(result.current.items[0].quantity).toBe(5);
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

  it('persists the bag to localStorage and restores it', () => {
    const first = setup();
    act(() => first.result.current.addItem(coat, { size: 'M', color: 'Obsidian', quantity: 2 }));
    first.unmount();

    // A fresh provider reads the persisted bag on mount.
    const { result } = setup();
    expect(result.current.items).toHaveLength(1);
    expect(result.current.totalItems).toBe(2);
  });

  it('survives corrupted localStorage instead of crashing', () => {
    localStorage.setItem('vampgen-cart-v2', '{not valid json');
    const { result } = setup();
    expect(result.current.items).toEqual([]);
  });
});
