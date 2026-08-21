import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { productInclude, serializeProduct } from '../../serializers/product';

const router = Router();

const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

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

  res.json(products.map(serializeProduct));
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

  res.json({ ...serializeProduct(product), related: related.map(serializeProduct) });
});

export default router;
