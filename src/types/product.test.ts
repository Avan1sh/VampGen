import { describe, it, expect } from 'vitest';
import { formatPrice, discountPercent } from './product';

describe('formatPrice', () => {
  it('always renders two decimal places', () => {
    expect(formatPrice(129.99)).toBe('$129.99');
    expect(formatPrice(40)).toBe('$40.00');
    expect(formatPrice(0)).toBe('$0.00');
  });

  it('rounds to the nearest cent', () => {
    expect(formatPrice(9.999)).toBe('$10.00');
  });
});

describe('discountPercent', () => {
  it('computes the percentage off the original price', () => {
    // 129.99 from 179.99 → ~27.8% → 28%
    expect(discountPercent(129.99, 179.99)).toBe(28);
    expect(discountPercent(50, 100)).toBe(50);
  });

  it('returns null when there is no original price', () => {
    expect(discountPercent(129.99)).toBeNull();
  });

  it('returns null when the "original" price is not actually higher', () => {
    expect(discountPercent(100, 100)).toBeNull();
    expect(discountPercent(100, 80)).toBeNull();
  });
});
