import express, { type Express } from 'express';
import path from 'node:path';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { corsOrigins, isProd } from './config/env';
import { prisma } from './config/prisma';
import { apiRouter } from './routes';
import { globalLimiter } from './middlewares/rateLimit';
import { requestLogger } from './middlewares/requestLogger';
import { globalErrorHandler, notFound } from './middlewares/globalErrorHandler';

const startedAt = Date.now();

export const app: Express = express();

if (isProd) app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads'), { maxAge: '7d' }));

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'TourPlan BD API', docs: '/health' });
});

app.get('/health', async (_req, res) => {
  let db = 'up';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = 'down';
  }
  res.status(db === 'up' ? 200 : 503).json({ status: db === 'up' ? 'ok' : 'degraded', db, uptime: Math.round((Date.now() - startedAt) / 1000), timestamp: new Date().toISOString() });
});

app.use('/api/v1', globalLimiter, requestLogger, apiRouter);
app.use(notFound);
app.use(globalErrorHandler);
