import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { HttpError } from '../../middleware/error';
import { cartItemInclude, clampQuantity, serializeCartItem } from '../../serializers/cart';

const router = Router();

// Every route here belongs to the signed-in shopper's own cart.
router.use(requireAuth);

const variantRef = z.object({
  productId: z.string().min(1), // product slug
  size: z.string().min(1),
  color: z.string().min(1),
});

const addSchema = variantRef.extend({ quantity: z.number().int().min(1).max(20).default(1) });
const setSchema = variantRef.extend({ quantity: z.number().int().min(0).max(20) });
const mergeSchema = z.object({
  items: z.array(addSchema).max(100),
});

/** The user's cart, created on first use. */
async function cartIdFor(userId: string): Promise<string> {
  const existing = await prisma.cart.findUnique({ where: { userId }, select: { id: true } });
  if (existing) return existing.id;
  const created = await prisma.cart.create({ data: { userId }, select: { id: true } });
  return created.id;
}

async function findVariant(ref: z.infer<typeof variantRef>) {
  const variant = await prisma.variant.findFirst({
    where: { size: ref.size, colorName: ref.color, product: { slug: ref.productId } },
    select: { id: true, stock: true },
  });
  if (!variant) {
    throw new HttpError(400, `${ref.productId} (${ref.size} / ${ref.color}) is unavailable`);
  }
  return variant;
}

/** Read the cart back in a stable order so the UI never reshuffles. */
async function readCart(cartId: string) {
  const items = await prisma.cartItem.findMany({
    where: { cartId },
    include: cartItemInclude,
    orderBy: { id: 'asc' },
  });
  return { items: items.map(serializeCartItem) };
}

// GET /api/cart
router.get('/', async (req, res) => {
  res.json(await readCart(await cartIdFor(req.user!.userId)));
});

// POST /api/cart/items — add to (or increment) a line
router.post('/items', async (req, res) => {
  const parsed = addSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid cart item' });
    return;
  }

  const cartId = await cartIdFor(req.user!.userId);
  const variant = await findVariant(parsed.data);
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId, variantId: variant.id } },
    select: { quantity: true },
  });

  const quantity = clampQuantity((existing?.quantity ?? 0) + parsed.data.quantity, variant.stock);
  if (quantity === 0) throw new HttpError(400, 'That variant is out of stock');

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId, variantId: variant.id } },
    create: { cartId, variantId: variant.id, quantity },
    update: { quantity },
  });

  res.status(201).json(await readCart(cartId));
});

// PATCH /api/cart/items — set an absolute quantity (0 removes the line)
router.patch('/items', async (req, res) => {
  const parsed = setSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid quantity' });
    return;
  }

  const cartId = await cartIdFor(req.user!.userId);
  const variant = await findVariant(parsed.data);
  const quantity = clampQuantity(parsed.data.quantity, variant.stock);

  if (quantity === 0) {
    await prisma.cartItem.deleteMany({ where: { cartId, variantId: variant.id } });
  } else {
    await prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId: variant.id } },
      create: { cartId, variantId: variant.id, quantity },
      update: { quantity },
    });
  }

  res.json(await readCart(cartId));
});

// DELETE /api/cart — empty the cart (used after checkout)
router.delete('/', async (req, res) => {
  const cartId = await cartIdFor(req.user!.userId);
  await prisma.cartItem.deleteMany({ where: { cartId } });
  res.json(await readCart(cartId));
});

/**
 * POST /api/cart/merge — fold a guest's local cart into the account cart.
 *
 * Quantities are reconciled with `max`, not a sum: adding 2 on a phone and 1 on
 * a laptop means the shopper wants 2, and summing would silently inflate the
 * bag. Unknown or out-of-stock variants are skipped rather than failing the
 * whole merge, so a stale localStorage cart can never block signing in.
 */
router.post('/merge', async (req, res) => {
  const parsed = mergeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart payload' });
    return;
  }

  const cartId = await cartIdFor(req.user!.userId);
  let merged = 0;
  const skipped: string[] = [];

  for (const item of parsed.data.items) {
    let variant;
    try {
      variant = await findVariant(item);
    } catch {
      skipped.push(item.productId);
      continue;
    }

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId, variantId: variant.id } },
      select: { quantity: true },
    });

    const quantity = clampQuantity(
      Math.max(existing?.quantity ?? 0, item.quantity),
      variant.stock
    );
    if (quantity === 0) {
      skipped.push(item.productId);
      continue;
    }

    await prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId: variant.id } },
      create: { cartId, variantId: variant.id, quantity },
      update: { quantity },
    });
    merged += 1;
  }

  res.json({ ...(await readCart(cartId)), merged, skipped });
});

export default router;
