import { Router } from 'express';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../../lib/prisma';
import { hashPassword, verifyPassword } from '../../lib/hash';
import { signToken } from '../../lib/jwt';
import { COOKIE_NAME, requireAuth } from '../../middleware/auth';

const router = Router();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const googleClient = new OAuth2Client();

const isProd = process.env.NODE_ENV === 'production';
const cookieOptions = {
  httpOnly: true,
  // Web (Vercel) and API (Render) live on different domains in prod, so the
  // session cookie must be SameSite=None + Secure to survive cross-site fetches.
  sameSite: isProd ? ('none' as const) : ('lax' as const),
  secure: isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(80),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: string;
  avatarUrl?: string | null;
}
const publicUser = (u: PublicUser): PublicUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  avatarUrl: u.avatarUrl ?? null,
});

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }
  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password) },
  });

  res.cookie(COOKIE_NAME, signToken({ userId: user.id, email: user.email, role: user.role }), cookieOptions);
  res.status(201).json({ user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid input' });
    return;
  }
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  res.cookie(COOKIE_NAME, signToken({ userId: user.id, email: user.email, role: user.role }), cookieOptions);
  res.json({ user: publicUser(user) });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: publicUser(user) });
});

// POST /api/auth/google — verify a Google ID token, then issue our own session
router.post('/google', async (req, res) => {
  if (!GOOGLE_CLIENT_ID) {
    res.status(501).json({ error: 'Google sign-in is not configured on the server' });
    return;
  }
  const credential = (req.body as { credential?: unknown })?.credential;
  if (typeof credential !== 'string') {
    res.status(400).json({ error: 'Missing Google credential' });
    return;
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    res.status(401).json({ error: 'Invalid Google credential' });
    return;
  }
  if (!payload?.email || !payload.email_verified) {
    res.status(401).json({ error: 'Google account has no verified email' });
    return;
  }

  const { sub, email, name, picture } = payload;
  // `sub` is Google's permanent account id; an email address can change hands.
  let user = await prisma.user.findUnique({ where: { googleId: sub } });
  if (!user) {
    // Never link to an existing account by email alone. Sign-up doesn't verify
    // addresses, so whoever registered this one may not own it, and linking
    // would leave them with password access to the real owner's account.
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
      res.status(409).json({
        error: 'An account with this email already exists. Sign in with your password instead.',
      });
      return;
    }
    user = await prisma.user.create({
      data: {
        email,
        name: name ?? email.split('@')[0],
        googleId: sub,
        avatarUrl: picture ?? null,
      },
    });
  }

  res.cookie(COOKIE_NAME, signToken({ userId: user.id, email: user.email, role: user.role }), cookieOptions);
  res.json({ user: publicUser(user) });
});

export default router;
