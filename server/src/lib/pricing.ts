/**
 * Order money rules — the single source of truth for what a customer pays.
 * Everything is integer cents; never floats.
 */

/** Spend at or above this (in cents) and shipping is free. */
export const FREE_SHIPPING_CENTS = 9_900; // $99.00
/** Flat rate charged below the free-shipping threshold. */
export const FLAT_SHIPPING_CENTS = 999; // $9.99

/** Shipping cost for a given subtotal. An empty order never pays shipping. */
export function shippingFor(subtotalCents: number): number {
  if (subtotalCents <= 0) return 0;
  return subtotalCents >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
}

/** Subtotal, shipping and total for a set of priced line items. */
export function totalsFor(lines: { unitPrice: number; quantity: number }[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const shipping = shippingFor(subtotal);
  return { subtotal, shipping, total: subtotal + shipping };
}
