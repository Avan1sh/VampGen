import type { Prisma } from '@prisma/client';

export type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export interface Address {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

/** Short human-friendly order reference derived from the id. */
export function orderNumber(id: string) {
  return `VG-${id.slice(0, 8).toUpperCase()}`;
}

export function serializeOrder(o: OrderWithItems) {
  let shippingAddress: Address | null = null;
  try {
    shippingAddress = JSON.parse(o.shippingAddress) as Address;
  } catch {
    shippingAddress = null;
  }
  return {
    id: o.id,
    orderNumber: orderNumber(o.id),
    email: o.email,
    status: o.status,
    subtotal: o.subtotal / 100,
    shipping: o.shipping / 100,
    total: o.total / 100,
    shippingAddress,
    items: o.items.map((i) => ({
      id: i.id,
      productName: i.productName,
      size: i.size,
      color: i.color,
      unitPrice: i.unitPrice / 100,
      quantity: i.quantity,
    })),
    createdAt: o.createdAt,
  };
}
