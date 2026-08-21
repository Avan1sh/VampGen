import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { HttpError } from '../../middleware/error';
import { serializeOrder } from '../../serializers/order';

const router = Router();

const FREE_SHIPPING_CENTS = 15000; // $150
const FLAT_SHIPPING_CENTS = 999; // $9.99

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
      await tx.variant.update({
        where: { id: variant.id },
        data: { stock: { decrement: item.quantity } },
      });
    }

    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_CENTS ? 0 : FLAT_SHIPPING_CENTS;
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
  });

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

export default router;
