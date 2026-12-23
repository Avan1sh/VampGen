import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './modules/auth/auth.routes';
import productsRouter from './modules/products/products.routes';
import collectionsRouter from './modules/collections/collections.routes';
import ordersRouter from './modules/orders/orders.routes';
import cartRouter from './modules/cart/cart.routes';
import wishlistRouter from './modules/wishlist/wishlist.routes';
import addressesRouter from './modules/addresses/addresses.routes';
import { HttpError, notFound, errorHandler } from './middleware/error';

const PRODUCTION_ORIGIN = 'https://vamp-gen.vercel.app';

// WEB_ORIGIN accepts a comma-separated list so the API can also serve a custom
// domain, a preview deployment, or local dev.
const allowedOrigins = [
  PRODUCTION_ORIGIN,
  ...(process.env.WEB_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
];

/**
 * Origins allowed to send credentialed requests. Exported for tests.
 *
 * Exact matches only: anyone can claim a *.vercel.app name, so a pattern such as
 * `vamp-gen-*` would let a stranger's site act as a signed-in shopper.
 */
export function isOriginAllowed(origin: string | undefined): boolean {
  // Same-origin/non-browser callers (curl, health checks) send no Origin.
  if (!origin) return true;
  return allowedOrigins.includes(origin);
}

const app = express();
// Behind Render's TLS-terminating proxy — needed for correct protocol/IP detection.
app.set('trust proxy', 1);

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) return callback(null, true);
      return callback(new HttpError(403, 'Origin not allowed'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'vampgen-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/collections', collectionsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/cart', cartRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/addresses', addressesRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
