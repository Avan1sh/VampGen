import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { HttpError } from '../../middleware/error';
import { productInclude, serializeProduct } from '../../serializers/product';

const router = Router();

router.use(requireAuth);

const productRef = z.object({ productId: z.string().min(1) }); // product slug
const mergeSchema = z.object({ productIds: z.array(z.string().min(1)).max(200) });

async function idForSlug(slug: string): Promise<string> {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) throw new HttpError(404, 'Product not found');
  return product.id;
}

/** The saved products, newest first. */
async function readWishlist(userId: string) {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    include: { product: { include: productInclude } },
    orderBy: { createdAt: 'desc' },
  });
  return { items: rows.map((r) => serializeProduct(r.product)) };
}

// GET /api/wishlist
router.get('/', async (req, res) => {
  res.json(await readWishlist(req.user!.userId));
});

// POST /api/wishlist — save a product (idempotent)
router.post('/', async (req, res) => {
  const parsed = productRef.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product' });
    return;
  }

  const userId = req.user!.userId;
  const productId = await idForSlug(parsed.data.productId);

  // Saving twice is a no-op rather than an error — the UI toggles freely.
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId },
    update: {},
  });

  res.status(201).json(await readWishlist(userId));
});

// DELETE /api/wishlist/:slug — remove a saved product
router.delete('/:slug', async (req, res) => {
  const userId = req.user!.userId;
  const productId = await idForSlug(req.params.slug);
  await prisma.wishlistItem.deleteMany({ where: { userId, productId } });
  res.json(await readWishlist(userId));
});

/**
 * POST /api/wishlist/merge — fold a guest's saved items into the account.
 * A wishlist is a set, so merging is a plain union; unknown slugs are skipped.
 */
router.post('/merge', async (req, res) => {
  const parsed = mergeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid wishlist payload' });
    return;
  }

  const userId = req.user!.userId;
  const products = await prisma.product.findMany({
    where: { slug: { in: parsed.data.productIds } },
    select: { id: true },
  });

  if (products.length > 0) {
    await prisma.wishlistItem.createMany({
      data: products.map((p) => ({ userId, productId: p.id })),
      skipDuplicates: true,
    });
  }

  res.json({
    ...(await readWishlist(userId)),
    merged: products.length,
    skipped: parsed.data.productIds.length - products.length,
  });
});

export default router;
