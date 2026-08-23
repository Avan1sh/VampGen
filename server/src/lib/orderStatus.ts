/** The lifecycle an order can move through. */
export const ORDER_STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Allowed forward moves. Orders never travel backwards, and terminal states
 * (delivered, cancelled) accept nothing further — an order that already
 * arrived cannot be "unshipped".
 */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PAID', 'CANCELLED'],
  PAID: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Whether an order may move from one status to another. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** The statuses reachable right now — handy for building an admin control. */
export function nextStatuses(from: OrderStatus): OrderStatus[] {
  return [...TRANSITIONS[from]];
}

/** Ordered fulfilment steps for the customer-facing tracker (cancelled is not a step). */
export const TRACKING_STEPS: OrderStatus[] = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED'];

/**
 * How far along the tracker an order is: the index of its current step, or -1
 * for a cancelled order, which leaves the happy path entirely.
 */
export function trackingProgress(status: OrderStatus): number {
  return TRACKING_STEPS.indexOf(status);
}
