import { describe, it, expect } from 'vitest';
import { shippingFor, totalsFor, FREE_SHIPPING_CENTS, FLAT_SHIPPING_CENTS } from './pricing';

describe('shippingFor', () => {
  it('charges the flat rate below the threshold', () => {
    expect(shippingFor(1)).toBe(FLAT_SHIPPING_CENTS);
    expect(shippingFor(5_000)).toBe(FLAT_SHIPPING_CENTS);
  });

  it('is free exactly at the threshold', () => {
    // Boundary: $99.00 qualifies, $98.99 does not.
    expect(shippingFor(FREE_SHIPPING_CENTS)).toBe(0);
    expect(shippingFor(FREE_SHIPPING_CENTS - 1)).toBe(FLAT_SHIPPING_CENTS);
  });

  it('is free above the threshold', () => {
    expect(shippingFor(12_999)).toBe(0);
  });

  it('never charges shipping on an empty order', () => {
    expect(shippingFor(0)).toBe(0);
    expect(shippingFor(-100)).toBe(0);
  });
});

describe('totalsFor', () => {
  it('sums line items by unit price and quantity', () => {
    const { subtotal } = totalsFor([
      { unitPrice: 1_000, quantity: 2 },
      { unitPrice: 550, quantity: 3 },
    ]);
    expect(subtotal).toBe(3_650);
  });

  it('adds flat shipping to a small order', () => {
    expect(totalsFor([{ unitPrice: 2_000, quantity: 1 }])).toEqual({
      subtotal: 2_000,
      shipping: FLAT_SHIPPING_CENTS,
      total: 2_000 + FLAT_SHIPPING_CENTS,
    });
  });

  it('waives shipping once the cart crosses the threshold', () => {
    // Two $60 items — each alone would pay shipping, together they do not.
    expect(totalsFor([{ unitPrice: 6_000, quantity: 2 }])).toEqual({
      subtotal: 12_000,
      shipping: 0,
      total: 12_000,
    });
  });

  it('treats an empty cart as zero', () => {
    expect(totalsFor([])).toEqual({ subtotal: 0, shipping: 0, total: 0 });
  });

  it('keeps money in whole cents (no float drift)', () => {
    const { total } = totalsFor([{ unitPrice: 1_999, quantity: 3 }]);
    expect(Number.isInteger(total)).toBe(true);
    expect(total).toBe(5_997 + FLAT_SHIPPING_CENTS);
  });
});
