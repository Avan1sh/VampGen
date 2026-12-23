import { describe, it, expect, vi } from 'vitest';

vi.mock('../../lib/prisma', () => ({ prisma: { $transaction: vi.fn() } }));

const { default: request } = await import('supertest');
const { default: app } = await import('../../app');
const { prisma } = await import('../../lib/prisma');

/**
 * A stand-in database holding one variant. Reads always report `seenStock`, as
 * they would for shoppers who all looked before anyone's purchase landed; the
 * conditional write runs against the live figure, as Postgres does.
 */
function stubDatabase({ seenStock, liveStock }: { seenStock: number; liveStock: number }) {
  const db = { stock: liveStock, orders: 0 };
  const tx = {
    variant: {
      findFirst: async () => ({
        id: 'v1',
        size: 'M',
        colorName: 'Obsidian',
        stock: seenStock,
        priceOverride: null,
        product: { name: 'Midnight Velvet Coat', basePrice: 12_999 },
      }),
      updateMany: async ({ where, data }: {
        where: { stock: { gte: number } };
        data: { stock: { decrement: number } };
      }) => {
        if (db.stock < where.stock.gte) return { count: 0 };
        db.stock -= data.stock.decrement;
        return { count: 1 };
      },
    },
    order: {
      create: async ({ data }: { data: object }) => {
        db.orders += 1;
        return { id: 'order-1234', createdAt: new Date(), ...data, items: [] };
      },
    },
  };
  vi.mocked(prisma.$transaction).mockImplementation(((fn: (t: unknown) => unknown) => fn(tx)) as never);
  return db;
}

const buy = (quantity: number) =>
  request(app)
    .post('/api/orders')
    .send({
      email: 'shopper@example.com',
      shippingAddress: {
        fullName: 'A', line1: 'B', city: 'C', state: 'D', postalCode: 'E', country: 'F',
      },
      items: [{ productId: 'midnight-velvet-coat', size: 'M', color: 'Obsidian', quantity }],
    });

describe('POST /api/orders stock', () => {
  it('sells the last item once when two shoppers buy it together', async () => {
    const db = stubDatabase({ seenStock: 1, liveStock: 1 });
    const results = await Promise.all([buy(1), buy(1)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(db).toEqual({ stock: 0, orders: 1 });
  });

  it('takes the purchased quantity out of stock', async () => {
    const db = stubDatabase({ seenStock: 5, liveStock: 5 });
    expect((await buy(3)).status).toBe(201);
    expect(db.stock).toBe(2);
  });

  it('says how many are left when the shopper asks for too many', async () => {
    const db = stubDatabase({ seenStock: 2, liveStock: 2 });
    const res = await buy(3);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Only 2 left of Midnight Velvet Coat');
    expect(db).toEqual({ stock: 2, orders: 0 });
  });
});
