import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { HttpError } from '../../middleware/error';
import { serializeAddress } from '../../serializers/address';

const router = Router();

// The address book is always the signed-in shopper's own.
router.use(requireAuth);

const addressSchema = z.object({
  fullName: z.string().min(1, 'Name is required').max(100),
  line1: z.string().min(1, 'Address is required').max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.string().min(1, 'State is required').max(100),
  postalCode: z.string().min(1, 'Postal code is required').max(20),
  country: z.string().min(1, 'Country is required').max(100),
  phone: z.string().max(30).optional(),
  isDefault: z.boolean().optional(),
});

/** Default first, then newest — the order the checkout picker should show. */
async function readBook(userId: string) {
  const rows = await prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
  });
  return { items: rows.map(serializeAddress) };
}

/** Assert the address exists and belongs to the caller. */
async function ownedAddress(id: string, userId: string) {
  const found = await prisma.address.findFirst({ where: { id, userId }, select: { id: true } });
  if (!found) throw new HttpError(404, 'Address not found');
  return found;
}

/** Exactly one default: clear the flag everywhere else in the same write. */
async function makeSoleDefault(userId: string, addressId: string) {
  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId, NOT: { id: addressId } }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
  ]);
}

// GET /api/addresses
router.get('/', async (req, res) => {
  res.json(await readBook(req.user!.userId));
});

// POST /api/addresses
router.post('/', async (req, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid address' });
    return;
  }

  const userId = req.user!.userId;
  const { isDefault, ...fields } = parsed.data;
  // The first address saved becomes the default automatically.
  const isFirst = (await prisma.address.count({ where: { userId } })) === 0;

  const created = await prisma.address.create({
    data: { ...fields, userId, isDefault: Boolean(isDefault) || isFirst },
  });
  if (created.isDefault) await makeSoleDefault(userId, created.id);

  res.status(201).json(await readBook(userId));
});

// PATCH /api/addresses/:id
router.patch('/:id', async (req, res) => {
  const parsed = addressSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid address' });
    return;
  }

  const userId = req.user!.userId;
  await ownedAddress(req.params.id, userId);
  const { isDefault, ...fields } = parsed.data;

  await prisma.address.update({ where: { id: req.params.id }, data: fields });
  if (isDefault) await makeSoleDefault(userId, req.params.id);

  res.json(await readBook(userId));
});

// PUT /api/addresses/:id/default — promote one address to the default
router.put('/:id/default', async (req, res) => {
  const userId = req.user!.userId;
  await ownedAddress(req.params.id, userId);
  await makeSoleDefault(userId, req.params.id);
  res.json(await readBook(userId));
});

// DELETE /api/addresses/:id
router.delete('/:id', async (req, res) => {
  const userId = req.user!.userId;
  await ownedAddress(req.params.id, userId);

  const wasDefault = await prisma.address.findUnique({
    where: { id: req.params.id },
    select: { isDefault: true },
  });
  await prisma.address.delete({ where: { id: req.params.id } });

  // Never leave the book without a default while addresses remain.
  if (wasDefault?.isDefault) {
    const next = await prisma.address.findFirst({ where: { userId }, orderBy: { id: 'asc' } });
    if (next) await makeSoleDefault(userId, next.id);
  }

  res.json(await readBook(userId));
});

export default router;
