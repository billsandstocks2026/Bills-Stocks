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
    app.use(cors({
        origin(origin, callback) {
            const isDevLocalOrigin = env.NODE_ENV !== 'production' &&
                Boolean(origin &&
                    /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(origin));
            const isVercelOrigin = Boolean(origin &&
                (origin.endsWith('.vercel.app') ||
                    (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`)));
            if (!origin || env.CORS_ORIGIN.includes(origin) || isDevLocalOrigin || isVercelOrigin) {
                callback(null, true);
            }
            else {
                callback(new Error('Not allowed by CORS'));
            }
        },
        credentials: true,
    }));
    app.use(cookieParser());
    app.use(express.json({
        limit: '2mb',
        verify: (req, _res, buf) => {
            req.rawBody = buf.toString('utf8');
        },
    }));
    const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 60,
        standardHeaders: true,
        legacyHeaders: false,
    });
    app.get('/api/health', async (req, res) => {
        if (req.query.db === '1') {
            if (!process.env.DATABASE_URL) {
                res.status(503).json({
                    status: 'error',
                    service: 'bills-and-stocks-api',
                    db: 'missing_database_url',
                    message: 'DATABASE_URL is not configured in server environment variables.',
                });
                return;
            }
            try {
                const { prisma } = await import('./lib/prisma.js');
                await prisma.$queryRaw `SELECT 1`;
                const [plansCount, usersCount] = await Promise.all([
                    prisma.plan.count(),
                    prisma.user.count(),
                ]);
                res.json({
                    status: 'ok',
                    service: 'bills-and-stocks-api',
                    db: 'connected',
                    plansCount,
                    usersCount,
                });
            }
            catch (err) {
                res.status(503).json({
                    status: 'error',
                    service: 'bills-and-stocks-api',
                    db: 'connection_failed',
                    code: err?.code || null,
                    message: String(err?.message || 'Database connection failed').slice(0, 300),
                });
            }
            return;
        }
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
    app.use((err, _req, res, _next) => {
        console.error('Unhandled server error:', err);
        const rawMsg = String(err?.message || '');
        const isDbError = !process.env.DATABASE_URL ||
            rawMsg.includes("Can't reach database server") ||
            rawMsg.includes('Prisma') ||
            rawMsg.includes('MaxClientsInSessionMode') ||
            rawMsg.includes('P1001') ||
            rawMsg.includes('P1002') ||
            rawMsg.includes('P2021') ||
            rawMsg.includes('P2024') ||
            String(err?.code || '').startsWith('P');
        const safeError = !process.env.DATABASE_URL
            ? 'DATABASE_URL is not configured on the server. Add it in Vercel Environment Variables.'
            : isDbError
                ? `Database error (${err?.code || 'DB'}): Unable to connect or query database. Check Vercel DATABASE_URL (use Supabase pooler port 6543 with ?pgbouncer=true&schema=saas).`
                : env.NODE_ENV === 'production'
                    ? 'Internal server error'
                    : rawMsg || 'Server error';
        res.status(err?.status || (isDbError ? 503 : 500)).json({ error: safeError });
    });
    return app;
}
