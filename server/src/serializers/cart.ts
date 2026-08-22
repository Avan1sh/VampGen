import type { Prisma } from '@prisma/client';

export const cartItemInclude = {
  variant: { include: { product: { include: { images: true } } } },
} satisfies Prisma.CartItemInclude;

export type CartItemWithVariant = Prisma.CartItemGetPayload<{ include: typeof cartItemInclude }>;

/** Stable client-side identity for a product + chosen variant. */
export function cartKey(slug: string, size: string, color: string): string {
  return `${slug}__${size}__${color}`;
}

/**
 * Map a DB cart row into the exact shape the client cart already uses, so the
 * UI is identical whether items come from localStorage or the server.
 */
export function serializeCartItem(item: CartItemWithVariant) {
  const { variant } = item;
  const { product } = variant;
  const image = [...product.images].sort((a, b) => a.position - b.position)[0]?.url ?? '';

  return {
    key: cartKey(product.slug, variant.size, variant.colorName),
    productId: product.slug,
    name: product.name,
    price: (variant.priceOverride ?? product.basePrice) / 100,
    image,
    size: variant.size,
    color: variant.colorName,
    quantity: item.quantity,
    /** Remaining stock, so the UI can cap quantity selectors. */
    stock: variant.stock,
  };
}

/** Clamp a requested quantity into what is actually purchasable. */
export function clampQuantity(requested: number, stock: number, max = 20): number {
  return Math.max(0, Math.min(requested, stock, max));
}
