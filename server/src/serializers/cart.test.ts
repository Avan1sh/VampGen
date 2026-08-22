import { describe, it, expect } from 'vitest';
import { cartKey, clampQuantity, serializeCartItem, type CartItemWithVariant } from './cart';

const item = (overrides: Record<string, unknown> = {}): CartItemWithVariant => {
  const { variant: variantOverrides, ...rest } = overrides as { variant?: object };
  return {
    id: 'ci1',
    cartId: 'c1',
    variantId: 'v1',
    quantity: 2,
    variant: {
      id: 'v1',
      productId: 'p1',
      size: 'M',
      colorName: 'Obsidian',
      colorHex: '#0a0a0a',
      sku: 'sku',
      stock: 10,
      priceOverride: null,
      product: {
        id: 'p1',
        slug: 'midnight-velvet-coat',
        name: 'Midnight Velvet Coat',
        basePrice: 12_999,
        images: [
          { id: 'i2', productId: 'p1', url: '/second.jpg', alt: '', position: 1 },
          { id: 'i1', productId: 'p1', url: '/first.jpg', alt: '', position: 0 },
        ],
      },
      ...variantOverrides,
    },
    ...rest,
  } as unknown as CartItemWithVariant;
};

describe('cartKey', () => {
  it('matches the client composite key format', () => {
    expect(cartKey('midnight-velvet-coat', 'M', 'Obsidian')).toBe('midnight-velvet-coat__M__Obsidian');
  });

  it('distinguishes variants of the same product', () => {
    expect(cartKey('a', 'M', 'Red')).not.toBe(cartKey('a', 'L', 'Red'));
    expect(cartKey('a', 'M', 'Red')).not.toBe(cartKey('a', 'M', 'Black'));
  });
});

describe('serializeCartItem', () => {
  it('produces the shape the client cart already uses', () => {
    expect(serializeCartItem(item())).toEqual({
      key: 'midnight-velvet-coat__M__Obsidian',
      productId: 'midnight-velvet-coat',
      name: 'Midnight Velvet Coat',
      price: 129.99,
      image: '/first.jpg',
      size: 'M',
      color: 'Obsidian',
      quantity: 2,
      stock: 10,
    });
  });

  it('uses the primary image by position, not array order', () => {
    expect(serializeCartItem(item()).image).toBe('/first.jpg');
  });

  it('prefers a variant price override over the base price', () => {
    const out = serializeCartItem(item({ variant: { priceOverride: 9_900 } }));
    expect(out.price).toBe(99);
  });
});

describe('clampQuantity', () => {
  it('passes through a valid quantity', () => {
    expect(clampQuantity(3, 10)).toBe(3);
  });

  it('never exceeds available stock', () => {
    expect(clampQuantity(8, 5)).toBe(5);
  });

  it('caps at the per-line maximum', () => {
    expect(clampQuantity(50, 999)).toBe(20);
  });

  it('floors at zero for negative or sold-out input', () => {
    expect(clampQuantity(-3, 10)).toBe(0);
    expect(clampQuantity(2, 0)).toBe(0);
  });
});
