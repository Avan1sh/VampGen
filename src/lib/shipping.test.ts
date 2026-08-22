import { describe, it, expect } from 'vitest';
import { calcShipping, amountToFreeShipping, FREE_SHIPPING_THRESHOLD, FLAT_SHIPPING } from './shipping';

describe('calcShipping', () => {
  it('charges the flat rate below the threshold', () => {
    expect(calcShipping(50)).toBe(FLAT_SHIPPING);
  });

  it('is free exactly at the threshold', () => {
    expect(calcShipping(FREE_SHIPPING_THRESHOLD)).toBe(0);
    expect(calcShipping(98.99)).toBe(FLAT_SHIPPING);
  });

  it('is free above the threshold', () => {
    expect(calcShipping(129.99)).toBe(0);
  });

  it('never charges shipping on an empty bag', () => {
    expect(calcShipping(0)).toBe(0);
  });
});

describe('amountToFreeShipping', () => {
  it('reports the remaining spend needed', () => {
    expect(amountToFreeShipping(79)).toBeCloseTo(20, 2);
  });

  it('is zero once free shipping is already earned', () => {
    expect(amountToFreeShipping(FREE_SHIPPING_THRESHOLD)).toBe(0);
    expect(amountToFreeShipping(150)).toBe(0);
  });

  it('is zero for an empty bag rather than the full threshold', () => {
    expect(amountToFreeShipping(0)).toBe(0);
  });
});
