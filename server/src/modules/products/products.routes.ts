import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { productInclude, serializeProduct } from '../../serializers/product';
import reviewsRouter from '../reviews/reviews.routes';

const router = Router();

const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

type Serialized = ReturnType<typeof serializeProduct>;

/**
 * Attach rating aggregates to serialized products in a single grouped query,
 * rather than one count per product (avoids an N+1 on listing pages).
 */
async function withRatings(products: Serialized[], dbIds: string[]) {
  if (products.length === 0) return products;

  const grouped = await prisma.review.groupBy({
    by: ['productId'],
    where: { productId: { in: dbIds } },
    _avg: { rating: true },
    _count: { rating: true },
  });

  const byId = new Map(grouped.map((g) => [g.productId, g]));
  return products.map((p, i) => {
    const g = byId.get(dbIds[i]);
    return {
      ...p,
      rating: {
        average: g?._avg.rating ? Math.round(g._avg.rating * 10) / 10 : 0,
        count: g?._count.rating ?? 0,
      },
    };
  });
}

function orderByFor(sort?: string): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case 'price-asc':
      return [{ basePrice: 'asc' }];
    case 'price-desc':
      return [{ basePrice: 'desc' }];
    case 'name':
      return [{ name: 'asc' }];
    default:
      return [{ featured: 'desc' }, { createdAt: 'asc' }];
  }
}

// GET /api/products?category=&world=&search=&sort=&featured=
router.get('/', async (req, res) => {
  const category = str(req.query.category);
  const world = str(req.query.world);
  const search = str(req.query.search);
  const sort = str(req.query.sort);
  const featured = str(req.query.featured);

  const where: Prisma.ProductWhereInput = {};
  if (category && category !== 'All') where.category = category;
  if (world) where.world = { slug: world };
  if (featured === 'true') where.featured = true;
  if (search) {
    // Postgres LIKE is case-sensitive, so `mode: 'insensitive'` (→ ILIKE) is required.
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: productInclude,
    orderBy: orderByFor(sort),
  });

  res.json(await withRatings(products.map(serializeProduct), products.map((p) => p.id)));
});

// GET /api/products/:slug  → product + related items
router.get('/:slug', async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { slug: req.params.slug },
    include: productInclude,
  });

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const related = await prisma.product.findMany({
    where: { worldId: product.worldId, NOT: { id: product.id } },
    include: productInclude,
    take: 4,
    orderBy: { createdAt: 'asc' },
  });

  const [withRating] = await withRatings([serializeProduct(product)], [product.id]);
  res.json({
    ...withRating,
    related: await withRatings(related.map(serializeProduct), related.map((p) => p.id)),
  });
});

// Nested resource: /api/products/:slug/reviews
router.use('/:slug/reviews', reviewsRouter);

export default router;
