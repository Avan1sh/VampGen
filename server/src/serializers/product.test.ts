import { describe, it, expect } from 'vitest';
import { serializeProduct, type ProductWithRelations } from './product';

/** Minimal DB-shaped product; override per test. */
function makeProduct(overrides: Partial<ProductWithRelations> = {}): ProductWithRelations {
  return {
    id: 'uuid-1',
    slug: 'midnight-velvet-coat',
    name: 'Midnight Velvet Coat',
    description: 'A coat.',
    details: JSON.stringify(['Velvet', 'Dry clean only']),
    category: 'Outerwear',
    worldId: 'world-1',
    basePrice: 12_999,
    originalPrice: 17_999,
    badge: 'Bestseller',
    featured: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    world: {
      id: 'world-1',
      slug: 'vampire-chic',
      name: 'Vampire Chic',
      tagline: '',
      description: '',
      image: '',
      createdAt: new Date(),
    },
    variants: [],
    images: [],
    ...overrides,
  } as ProductWithRelations;
}

const variant = (size: string, colorName: string, colorHex = '#000') => ({
  id: `v-${size}-${colorName}`,
  productId: 'uuid-1',
  size,
  colorName,
  colorHex,
  sku: `sku-${size}-${colorName}`,
  stock: 5,
  priceOverride: null,
});

describe('serializeProduct', () => {
  it('exposes the slug as the public id', () => {
    expect(serializeProduct(makeProduct()).id).toBe('midnight-velvet-coat');
  });

  it('converts cents to dollars', () => {
    const out = serializeProduct(makeProduct());
    expect(out.price).toBe(129.99);
    expect(out.originalPrice).toBe(179.99);
  });

  it('omits originalPrice when there is no discount', () => {
    expect(serializeProduct(makeProduct({ originalPrice: null })).originalPrice).toBeUndefined();
  });

  it('parses JSON-encoded details back into an array', () => {
    expect(serializeProduct(makeProduct()).details).toEqual(['Velvet', 'Dry clean only']);
  });

  it('orders sizes by garment order, not alphabetically', () => {
    const out = serializeProduct(
      makeProduct({
        variants: [variant('L', 'Obsidian'), variant('XS', 'Obsidian'), variant('M', 'Obsidian')],
      } as Partial<ProductWithRelations>)
    );
    expect(out.sizes).toEqual(['XS', 'M', 'L']);
  });

  it('de-duplicates sizes and colours across variants', () => {
    const out = serializeProduct(
      makeProduct({
        variants: [
          variant('M', 'Obsidian', '#0a0a0a'),
          variant('L', 'Obsidian', '#0a0a0a'),
          variant('M', 'Oxblood', '#4a0d0d'),
        ],
      } as Partial<ProductWithRelations>)
    );
    expect(out.sizes).toEqual(['M', 'L']);
    expect(out.colors).toEqual([
      { name: 'Obsidian', hex: '#0a0a0a' },
      { name: 'Oxblood', hex: '#4a0d0d' },
    ]);
  });

  it('returns images ordered by position', () => {
    const out = serializeProduct(
      makeProduct({
        images: [
          { id: 'i2', productId: 'uuid-1', url: '/second.jpg', alt: '', position: 1 },
          { id: 'i1', productId: 'uuid-1', url: '/first.jpg', alt: '', position: 0 },
        ],
      } as Partial<ProductWithRelations>)
    );
    expect(out.images).toEqual(['/first.jpg', '/second.jpg']);
  });
});
