import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { productInclude, serializeProduct, serializeWorld } from '../../serializers/product';

const router = Router();

// GET /api/collections  → all worlds
router.get('/', async (_req, res) => {
  const worlds = await prisma.world.findMany({ orderBy: { createdAt: 'asc' } });
  res.json(worlds.map(serializeWorld));
});

// GET /api/collections/:slug  → world + its products
router.get('/:slug', async (req, res) => {
  const world = await prisma.world.findUnique({ where: { slug: req.params.slug } });

  if (!world) {
    res.status(404).json({ error: 'Collection not found' });
    return;
  }

  const products = await prisma.product.findMany({
    where: { worldId: world.id },
    include: productInclude,
    orderBy: [{ featured: 'desc' }, { createdAt: 'asc' }],
  });

  res.json({ ...serializeWorld(world), products: products.map(serializeProduct) });
});

export default router;
