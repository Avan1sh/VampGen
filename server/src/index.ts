import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './modules/auth/auth.routes';
import productsRouter from './modules/products/products.routes';
import collectionsRouter from './modules/collections/collections.routes';
import ordersRouter from './modules/orders/orders.routes';
import { notFound, errorHandler } from './middleware/error';

const app = express();
// Behind Render's TLS-terminating proxy — needed for correct protocol/IP detection.
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 4000;
// WEB_ORIGIN accepts a comma-separated list so the API can serve the production
// site, a custom domain, and local dev without a redeploy per URL.
const allowedOrigins = (process.env.WEB_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin/non-browser callers (curl, health checks) that send no Origin.
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // Vercel preview deployments for this project (e.g. vamp-gen-git-branch-user.vercel.app)
      if (/^https:\/\/vamp-?gen[a-z0-9-]*\.vercel\.app$/.test(origin)) return callback(null, true);
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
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

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🦇 VAMPGEN API listening on http://localhost:${PORT}`);
});
