import { describe, it, expect, vi, beforeEach } from 'vitest';

const getPayload = vi.hoisted(() => {
  process.env.GOOGLE_CLIENT_ID = 'test-client'; // read when the routes load
  return vi.fn();
});

vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = async () => ({ getPayload });
  },
}));
vi.mock('../../lib/prisma', () => ({
  prisma: { user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() } },
}));

const { default: request } = await import('supertest');
const { default: app } = await import('../../app');
const { prisma } = await import('../../lib/prisma');

const google = { sub: 'g-1', email: 'ada@example.com', email_verified: true, name: 'Ada' };
const account = { id: 'u1', email: 'ada@example.com', name: 'Ada', role: 'CUSTOMER' };

/** Make lookups answer from a set of stored users. */
function stubUsers(...users: Record<string, unknown>[]) {
  vi.mocked(prisma.user.findUnique).mockImplementation((({ where }: { where: object }) => {
    const [key, value] = Object.entries(where)[0];
    return Promise.resolve(users.find((u) => u[key] === value) ?? null);
  }) as never);
}

const signIn = () => request(app).post('/api/auth/google').send({ credential: 'token' });

beforeEach(() => {
  vi.clearAllMocks();
  getPayload.mockReturnValue(google);
});

describe('POST /api/auth/google', () => {
  it('creates an account for a new shopper', async () => {
    stubUsers();
    vi.mocked(prisma.user.create).mockResolvedValue(account as never);
    const res = await signIn();
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('signs in a shopper who already uses Google, even if their email changed', async () => {
    stubUsers({ ...account, email: 'old@example.com', googleId: 'g-1' });
    const res = await signIn();
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe('u1');
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('refuses to link to a password account with the same email', async () => {
    // Whoever registered it never proved they own the address.
    stubUsers({ ...account, googleId: null, passwordHash: 'hash' });
    const res = await signIn();
    expect(res.status).toBe(409);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('rejects a Google account whose email is unverified', async () => {
    getPayload.mockReturnValue({ ...google, email_verified: false });
    stubUsers();
    expect((await signIn()).status).toBe(401);
  });
});
