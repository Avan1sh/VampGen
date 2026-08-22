/**
 * Client-side mirror of the server's shipping rule, used to preview totals in
 * the cart and at checkout. The server recomputes every figure at order time —
 * this is display only and must never be trusted as the charged amount.
 */

/** Spend at or above this (in dollars) and shipping is free. */
export const FREE_SHIPPING_THRESHOLD = 99;
/** Flat rate charged below the free-shipping threshold. */
export const FLAT_SHIPPING = 9.99;

/** Shipping cost for a given subtotal. An empty bag never pays shipping. */
export function calcShipping(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING;
}

/** How much more the shopper must add to unlock free shipping (0 once met). */
export function amountToFreeShipping(subtotal: number): number {
  if (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return FREE_SHIPPING_THRESHOLD - subtotal;
}
