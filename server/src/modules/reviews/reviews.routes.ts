import { Router, type Request } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { HttpError } from '../../middleware/error';
import { serializeReview, summarizeRatings } from '../../serializers/review';

// Mounted at /api/products/:slug/reviews — `mergeParams` keeps :slug available.
const router = Router({ mergeParams: true });

const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Rating is required').max(5),
  body: z.string().min(10, 'Tell us a little more (10 characters minimum)').max(2000),
});

/** `mergeParams` widens params to `string | string[]`; take the first value. */
function slugOf(req: Request): string {
  const slug = req.params.slug;
  return Array.isArray(slug) ? slug[0] : slug;
}

/** Resolve a product slug to its id, 404-ing when unknown. */
async function productIdForSlug(slug: string): Promise<string> {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) throw new HttpError(404, 'Product not found');
  return product.id;
}

/** Has this user ever bought this product? Used to mark verified reviews. */
async function hasPurchased(userId: string, productId: string): Promise<boolean> {
  const item = await prisma.orderItem.findFirst({
    where: {
      order: { userId },
      variant: { productId },
    },
    select: { id: true },
  });
  return item !== null;
}

// GET /api/products/:slug/reviews — public list plus rating summary
router.get('/', optionalAuth, async (req, res) => {
  const productId = await productIdForSlug(slugOf(req));

  const reviews = await prisma.review.findMany({
    where: { productId },
    include: { user: { select: { name: true, avatarUrl: true } } },
    orderBy: [{ verified: 'desc' }, { createdAt: 'desc' }],
  });

  const summary = summarizeRatings(reviews.map((r) => r.rating));
  const mine = req.user ? reviews.find((r) => r.userId === req.user!.userId) : undefined;

  res.json({
    summary,
    reviews: reviews.map(serializeReview),
    // Lets the UI switch between "Write a review" and "Edit your review".
    myReviewId: mine?.id ?? null,
  });
});

// POST /api/products/:slug/reviews — create or update the signed-in user's review
router.post('/', requireAuth, async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid review' });
    return;
  }

  const productId = await productIdForSlug(slugOf(req));
  const userId = req.user!.userId;
  const verified = await hasPurchased(userId, productId);
  const { rating, body } = parsed.data;

  // Upsert keeps the one-review-per-product rule race-safe at the DB level.
  const review = await prisma.review.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId, rating, body, verified },
    update: { rating, body, verified },
    include: { user: { select: { name: true, avatarUrl: true } } },
  });

  res.status(201).json(serializeReview(review));
});

// DELETE /api/products/:slug/reviews — remove the signed-in user's own review
router.delete('/', requireAuth, async (req, res) => {
  const productId = await productIdForSlug(slugOf(req));
  const userId = req.user!.userId;

  const existing = await prisma.review.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true },
  });
  if (!existing) throw new HttpError(404, 'You have not reviewed this product');

  await prisma.review.delete({ where: { id: existing.id } });
  res.status(204).end();
});

export default router;
