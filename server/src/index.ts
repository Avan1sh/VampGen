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
const WEB_ORIGIN = process.env.WEB_ORIGIN || 'http://localhost:3000';

app.use(cors({ origin: WEB_ORIGIN, credentials: true }));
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
