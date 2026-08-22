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

const authorSelect = { user: { select: { name: true, avatarUrl: true } } };

/** `mergeParams` widens params to `string | string[]`; take the first value. */
function paramOf(req: Request, name: 'slug' | 'reviewId'): string {
  const value = req.params[name];
  return Array.isArray(value) ? value[0] : value;
}

const slugOf = (req: Request) => paramOf(req, 'slug');
const reviewIdOf = (req: Request) => paramOf(req, 'reviewId');

/** Resolve a product slug to its id, 404-ing when unknown. */
async function productIdForSlug(slug: string): Promise<string> {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) throw new HttpError(404, 'Product not found');
  return product.id;
}

/** Has this user ever bought this product? Used to mark verified reviews. */
async function hasPurchased(userId: string, productId: string): Promise<boolean> {
  const item = await prisma.orderItem.findFirst({
    where: { order: { userId }, variant: { productId } },
    select: { id: true },
  });
  return item !== null;
}

/**
 * Load a review and assert the caller wrote it. Returns 404 rather than 403 for
 * reviews owned by someone else, so ids can't be probed for existence.
 */
async function ownedReview(reviewId: string, userId: string, productId: string) {
  const review = await prisma.review.findFirst({
    where: { id: reviewId, userId, productId },
    select: { id: true },
  });
  if (!review) throw new HttpError(404, 'Review not found');
  return review;
}

// GET /api/products/:slug/reviews — public list plus rating summary
router.get('/', optionalAuth, async (req, res) => {
  const productId = await productIdForSlug(slugOf(req));
  const viewerId = req.user?.userId ?? null;

  const reviews = await prisma.review.findMany({
    where: { productId },
    include: authorSelect,
    orderBy: [{ createdAt: 'desc' }],
  });

  res.json({
    summary: summarizeRatings(reviews.map((r) => r.rating)),
    reviews: reviews.map((r) => serializeReview(r, viewerId)),
  });
});

// POST /api/products/:slug/reviews — add a review (a shopper may add several)
router.post('/', requireAuth, async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid review' });
    return;
  }

  const productId = await productIdForSlug(slugOf(req));
  const userId = req.user!.userId;
  const { rating, body } = parsed.data;

  const review = await prisma.review.create({
    data: { userId, productId, rating, body, verified: await hasPurchased(userId, productId) },
    include: authorSelect,
  });

  res.status(201).json(serializeReview(review, userId));
});

// PATCH /api/products/:slug/reviews/:reviewId — edit one of your own reviews
router.patch('/:reviewId', requireAuth, async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid review' });
    return;
  }

  const productId = await productIdForSlug(slugOf(req));
  const userId = req.user!.userId;
  await ownedReview(reviewIdOf(req), userId, productId);

  const review = await prisma.review.update({
    where: { id: reviewIdOf(req) },
    data: { rating: parsed.data.rating, body: parsed.data.body },
    include: authorSelect,
  });

  res.json(serializeReview(review, userId));
});

// DELETE /api/products/:slug/reviews/:reviewId — remove one of your own reviews
router.delete('/:reviewId', requireAuth, async (req, res) => {
  const productId = await productIdForSlug(slugOf(req));
  const userId = req.user!.userId;
  await ownedReview(reviewIdOf(req), userId, productId);

  await prisma.review.delete({ where: { id: reviewIdOf(req) } });
  res.status(204).end();
});

export default router;
