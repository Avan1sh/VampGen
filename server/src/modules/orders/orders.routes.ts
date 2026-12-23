import { Router, type Request } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { HttpError } from '../../middleware/error';
import { serializeOrder } from '../../serializers/order';
import { shippingFor } from '../../lib/pricing';
import { ORDER_STATUSES, canTransition, isOrderStatus } from '../../lib/orderStatus';

const router = Router();

/** Prisma's default 2s wait for a connection is too short while Neon wakes up. */
const TRANSACTION_OPTIONS = { maxWait: 20_000 };

/** Express 5 types multi-segment route params as `string | string[]`. */
function orderIdOf(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

const addressSchema = z.object({
  fullName: z.string().min(1, 'Name is required').max(100),
  line1: z.string().min(1, 'Address is required').max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.string().min(1, 'State is required').max(100),
  postalCode: z.string().min(1, 'Postal code is required').max(20),
  country: z.string().min(1, 'Country is required').max(100),
  phone: z.string().max(30).optional(),
});

const checkoutSchema = z.object({
  email: z.string().email('Enter a valid email'),
  shippingAddress: addressSchema,
  items: z
    .array(
      z.object({
        productId: z.string(),
        size: z.string(),
        color: z.string(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Your bag is empty'),
});

// POST /api/orders — create an order from the cart (server validates price + stock)
router.post('/', optionalAuth, async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid checkout data' });
    return;
  }
  const { email, shippingAddress, items } = parsed.data;
  const userId = req.user?.userId ?? null;

  const order = await prisma.$transaction(async (tx) => {
    let subtotal = 0;
    const orderItems: {
      variantId: string;
      productName: string;
      size: string;
      color: string;
      unitPrice: number;
      quantity: number;
    }[] = [];

    for (const item of items) {
      const variant = await tx.variant.findFirst({
        where: { size: item.size, colorName: item.color, product: { slug: item.productId } },
        include: { product: true },
      });
      if (!variant) {
        throw new HttpError(400, `${item.productId} (${item.size} / ${item.color}) is unavailable`);
      }
      if (variant.stock < item.quantity) {
        throw new HttpError(400, `Only ${variant.stock} left of ${variant.product.name}`);
      }
      const unitPrice = variant.priceOverride ?? variant.product.basePrice;
      subtotal += unitPrice * item.quantity;
      orderItems.push({
        variantId: variant.id,
        productName: variant.product.name,
        size: variant.size,
        color: variant.colorName,
        unitPrice,
        quantity: item.quantity,
      });
      // The check above only gives a friendlier message. Two shoppers can both
      // pass it, so the write itself must refuse to take stock that has gone.
      const reserved = await tx.variant.updateMany({
        where: { id: variant.id, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (reserved.count === 0) {
        throw new HttpError(409, `${variant.product.name} just sold out in that quantity`);
      }
    }

    const shipping = shippingFor(subtotal);
    const total = subtotal + shipping;

    return tx.order.create({
      data: {
        userId,
        email,
        status: 'PAID', // simulated payment success
        subtotal,
        shipping,
        total,
        shippingAddress: JSON.stringify(shippingAddress),
        items: { create: orderItems },
      },
      include: { items: true },
    });
  }, TRANSACTION_OPTIONS);

  res.status(201).json(serializeOrder(order));
});

// GET /api/orders — the signed-in user's order history
router.get('/', requireAuth, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.userId },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders.map(serializeOrder));
});

// GET /api/orders/:id — a single order (the unguessable id acts as the access token,
// so guest confirmations work without a session)
router.get('/:id', async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: true },
  });
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  res.json(serializeOrder(order));
});

/**
 * PATCH /api/orders/:id/status — advance an order through fulfilment.
 *
 * Staff-only: shoppers must not be able to mark their own parcel delivered.
 * Transitions are validated so an order can only move forward through the
 * lifecycle, never backwards or out of a terminal state.
 */
router.patch('/:id/status', requireAuth, async (req, res) => {
  if (req.user!.role !== 'ADMIN') {
    throw new HttpError(403, 'Only staff can update order status');
  }

  const next = (req.body as { status?: unknown })?.status;
  if (!isOrderStatus(next)) {
    res.status(400).json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}` });
    return;
  }

  const order = await prisma.order.findUnique({
    where: { id: orderIdOf(req) },
    select: { status: true },
  });
  if (!order) throw new HttpError(404, 'Order not found');

  const current = isOrderStatus(order.status) ? order.status : 'PENDING';
  if (current === next) {
    res.status(400).json({ error: `Order is already ${next}` });
    return;
  }
  if (!canTransition(current, next)) {
    throw new HttpError(409, `Cannot move an order from ${current} to ${next}`);
  }

  const updated = await prisma.order.update({
    where: { id: orderIdOf(req) },
    data: { status: next },
    include: { items: true },
  });
  res.json(serializeOrder(updated));
});

export default router;
