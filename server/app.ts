import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './lib/env.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { usersRouter } from './routes/users.js';
import { tenantDataRouter } from './routes/tenantData.js';
import { tenantModulesRouter } from './routes/tenantModules.js';
import { billingRouter } from './routes/billing.js';
import { webhooksRouter } from './routes/webhooks.js';
import { superadminRouter } from './routes/superadmin.js';
import { financeRouter } from './routes/finance.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        const isDevLocalOrigin =
          env.NODE_ENV !== 'production' &&
          Boolean(
            origin &&
              /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(
                origin
              )
          );
        const isVercelOrigin = Boolean(
          origin &&
            (origin.endsWith('.vercel.app') ||
              (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`))
        );
        if (!origin || env.CORS_ORIGIN.includes(origin) || isDevLocalOrigin || isVercelOrigin) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(
    express.json({
      limit: '2mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'bills-and-stocks-api' });
  });

  app.use('/api/public', publicRouter);
  app.use('/api/webhooks', webhooksRouter);
  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/tenant/modules', tenantModulesRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/superadmin', superadminRouter);
  app.use('/api', financeRouter);
  app.use('/api', tenantDataRouter);

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(err?.status || 500).json({
      error: env.NODE_ENV === 'production' ? 'Internal server error' : err?.message || 'Server error',
    });
  });

  return app;
}
