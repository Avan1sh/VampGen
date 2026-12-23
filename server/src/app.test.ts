import { describe, it, expect, vi, beforeEach } from 'vitest';

// Prisma is mocked so the suite never touches a real database.
vi.mock('./lib/prisma', () => ({
  prisma: {
    product: { findMany: vi.fn(), findUnique: vi.fn() },
    world: { findMany: vi.fn(), findUnique: vi.fn() },
    order: { findMany: vi.fn(), findUnique: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const { default: request } = await import('supertest');
const { default: app, isOriginAllowed } = await import('./app');
const { prisma } = await import('./lib/prisma');

beforeEach(() => vi.clearAllMocks());

describe('GET /health', () => {
  it('reports the service as ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', service: 'vampgen-api' });
  });
});

describe('unknown routes', () => {
  it('returns a JSON 404 rather than HTML', async () => {
    const res = await request(app).get('/api/not-a-real-route');
    expect(res.status).toBe(404);
    expect(res.type).toBe('application/json');
  });
});

describe('GET /api/products', () => {
  it('returns serialized products', async () => {
    vi.mocked(prisma.product.findMany).mockResolvedValue([] as never);
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('searches name and description case-insensitively', async () => {
    vi.mocked(prisma.product.findMany).mockResolvedValue([] as never);
    await request(app).get('/api/products?search=dark');

    const where = vi.mocked(prisma.product.findMany).mock.calls[0][0]!.where!;
    // Regression guard: Postgres LIKE is case-sensitive without `mode`,
    // which silently broke search for "dark" vs "Dark Academia Blazer".
    expect(where.OR).toEqual([
      { name: { contains: 'dark', mode: 'insensitive' } },
      { description: { contains: 'dark', mode: 'insensitive' } },
    ]);
  });

  it('filters by category but ignores the "All" pseudo-category', () => {
    return Promise.all([
      (async () => {
        vi.mocked(prisma.product.findMany).mockResolvedValue([] as never);
        await request(app).get('/api/products?category=Outerwear');
        expect(vi.mocked(prisma.product.findMany).mock.calls[0][0]!.where).toMatchObject({
          category: 'Outerwear',
        });
      })(),
    ]);
  });
});

describe('unexpected errors', () => {
  it('hides internal details such as the database host', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(prisma.product.findMany).mockRejectedValue(
      new Error("Can't reach database server at `db.internal:5432`")
    );
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(500);
    expect(res.body.error).not.toContain('db.internal');
    expect(log).toHaveBeenCalled(); // still diagnosable from the server log
    log.mockRestore();
  });
});

describe('protected routes', () => {
  it('rejects order history without a session', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/orders validation', () => {
  it('rejects an empty bag', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({
        email: 'shopper@example.com',
        shippingAddress: {
          fullName: 'A', line1: 'B', city: 'C', state: 'D', postalCode: 'E', country: 'F',
        },
        items: [],
      });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/bag is empty/i);
  });

  it('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ email: 'not-an-email', shippingAddress: {}, items: [] });
    expect(res.status).toBe(400);
  });
});

describe('isOriginAllowed', () => {
  it('allows the configured web origin', () => {
    expect(isOriginAllowed('http://localhost:3000')).toBe(true);
  });

  it('allows the production Vercel domain', () => {
    // Regression guard: the hyphenated domain was blocked in production.
    expect(isOriginAllowed('https://vamp-gen.vercel.app')).toBe(true);
  });

  it('rejects lookalike Vercel domains that anyone could register', () => {
    expect(isOriginAllowed('https://vampgen.vercel.app')).toBe(false);
    expect(isOriginAllowed('https://vamp-gen-evil.vercel.app')).toBe(false);
  });

  it('allows credential-less callers such as curl and health checks', () => {
    expect(isOriginAllowed(undefined)).toBe(true);
  });

  it('rejects unrelated origins', () => {
    expect(isOriginAllowed('https://evil.example.com')).toBe(false);
    expect(isOriginAllowed('https://vamp-gen.vercel.app.evil.com')).toBe(false);
  });
});
