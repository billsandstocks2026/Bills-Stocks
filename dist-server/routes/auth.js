import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { generateRandomToken, hashPassword, sha256, signAccessToken, signRefreshToken, verifyPassword, verifyRefreshToken, } from '../lib/security.js';
import { env } from '../lib/env.js';
import { sendEmail } from '../lib/email.js';
import { authenticate } from '../middleware/auth.js';
export const authRouter = Router();
const REFRESH_COOKIE_NAME = 'bs_refresh_token';
function setRefreshCookie(res, token) {
    res.cookie(REFRESH_COOKIE_NAME, token, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
        path: '/api/auth',
    });
}
const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
});
async function handleLogin(req, res, superAdminOnly) {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid email or password format', details: parsed.error.flatten() });
        return;
    }
    if (!process.env.DATABASE_URL) {
        res.status(503).json({
            error: 'DATABASE_URL is not configured on the server. Add it in Vercel Environment Variables and redeploy.',
        });
        return;
    }
    try {
        const email = parsed.data.email.trim().toLowerCase();
        const user = await prisma.user.findFirst({
            where: { email, deletedAt: null },
            include: { tenant: { include: { category: true } } },
        });
        const ipAddress = req.ip || req.socket.remoteAddress || null;
        const deviceInfo = req.headers['user-agent'] || null;
        if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
            await prisma.loginHistory
                .create({
                data: {
                    userId: user?.id ?? null,
                    tenantId: user?.tenantId ?? null,
                    email,
                    ipAddress,
                    deviceInfo,
                    status: 'FAILED',
                    failureReason: 'Invalid credentials',
                },
            })
                .catch(() => { });
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        if (!user.isActive) {
            res.status(403).json({ error: 'Account is deactivated' });
            return;
        }
        if (superAdminOnly && user.role !== 'SUPER_ADMIN') {
            res.status(403).json({ error: 'Super Admin access required' });
            return;
        }
        if (!superAdminOnly && user.role === 'SUPER_ADMIN') {
            res.status(403).json({ error: 'Use /superadmin/login for platform admin access' });
            return;
        }
        const rawRefreshToken = signRefreshToken(user.id, generateRandomToken(16));
        const tokenHash = sha256(rawRefreshToken);
        await prisma.refreshToken.create({
            data: {
                userId: user.id,
                tokenHash,
                expiresAt: new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000),
                ipAddress,
                userAgent: deviceInfo,
            },
        });
        await prisma.user
            .update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        })
            .catch(() => { });
        await prisma.loginHistory
            .create({
            data: {
                userId: user.id,
                tenantId: user.tenantId,
                email,
                ipAddress,
                deviceInfo,
                status: 'SUCCESS',
            },
        })
            .catch(() => { });
        const accessToken = signAccessToken({
            sub: user.id,
            email: user.email,
            role: user.role,
            tenantId: user.tenantId,
        });
        setRefreshCookie(res, rawRefreshToken);
        res.json({
            accessToken,
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                tenantId: user.tenantId,
                categoryCode: user.tenant?.category?.code || null,
                emailVerified: Boolean(user.emailVerifiedAt),
            },
        });
    }
    catch (err) {
        console.error('Login error:', err);
        const msg = String(err?.message || '');
        const isDb = msg.includes("Can't reach database server") ||
            msg.includes('Prisma') ||
            msg.includes('MaxClientsInSessionMode') ||
            String(err?.code || '').startsWith('P');
        res.status(503).json({
            error: isDb
                ? `Database connection error (${err?.code || 'DB'}): Check Vercel DATABASE_URL (use Supabase pooler port 6543 with ?pgbouncer=true&schema=saas).`
                : 'Login failed due to a server error. Please try again.',
        });
    }
}
authRouter.post('/login', (req, res) => handleLogin(req, res, false));
authRouter.post('/superadmin-login', (req, res) => handleLogin(req, res, true));
authRouter.post('/refresh', async (req, res) => {
    try {
        const token = req.cookies?.[REFRESH_COOKIE_NAME];
        if (!token) {
            res.status(401).json({ error: 'Missing refresh token' });
            return;
        }
        const decoded = verifyRefreshToken(token);
        const tokenHash = sha256(token);
        const existing = await prisma.refreshToken.findFirst({
            where: { tokenHash, userId: decoded.sub, revokedAt: null },
        });
        if (!existing || existing.expiresAt < new Date()) {
            res.status(401).json({ error: 'Refresh token expired or revoked' });
            return;
        }
        const user = await prisma.user.findFirst({
            where: { id: decoded.sub, isActive: true, deletedAt: null },
        });
        if (!user) {
            res.status(401).json({ error: 'User not found or inactive' });
            return;
        }
        // Rotate refresh token
        await prisma.refreshToken.update({
            where: { id: existing.id },
            data: { revokedAt: new Date() },
        });
        const newRawRefresh = signRefreshToken(user.id, generateRandomToken(16));
        await prisma.refreshToken.create({
            data: {
                userId: user.id,
                tokenHash: sha256(newRawRefresh),
                expiresAt: new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000),
                ipAddress: req.ip || null,
                userAgent: req.headers['user-agent'] || null,
            },
        });
        const accessToken = signAccessToken({
            sub: user.id,
            email: user.email,
            role: user.role,
            tenantId: user.tenantId,
        });
        setRefreshCookie(res, newRawRefresh);
        res.json({ accessToken });
    }
    catch {
        res.status(401).json({ error: 'Invalid refresh token' });
    }
});
authRouter.post('/logout', async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
        await prisma.refreshToken.updateMany({
            where: { tokenHash: sha256(token), revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.json({ ok: true });
});
authRouter.get('/me', authenticate, async (req, res) => {
    const user = await prisma.user.findFirst({
        where: { id: req.auth.sub, deletedAt: null },
        select: {
            id: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            tenantId: true,
            emailVerifiedAt: true,
            tenant: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    status: true,
                    trialStart: true,
                    trialEnd: true,
                    categoryId: true,
                },
            },
        },
    });
    res.json({ user });
});
authRouter.post('/verify-email', async (req, res) => {
    const schema = z.object({ token: z.string().min(10) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid verification token' });
        return;
    }
    const user = await prisma.user.findFirst({
        where: { emailVerifyToken: sha256(parsed.data.token), deletedAt: null },
    });
    if (!user) {
        res.status(400).json({ error: 'Verification token is invalid or expired' });
        return;
    }
    await prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date(), emailVerifyToken: null },
    });
    res.json({ ok: true, message: 'Email verified successfully' });
});
authRouter.post('/forgot-password', async (req, res) => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Valid email is required' });
        return;
    }
    const user = await prisma.user.findFirst({
        where: { email: parsed.data.email.trim().toLowerCase(), deletedAt: null },
    });
    // Always return 200 to prevent email enumeration
    if (user) {
        const rawToken = generateRandomToken(24);
        await prisma.user.update({
            where: { id: user.id },
            data: {
                resetPasswordToken: sha256(rawToken),
                resetPasswordExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
            },
        });
        const resetUrl = `${env.APP_URL}/reset-password?token=${rawToken}`;
        await sendEmail({
            to: user.email,
            subject: 'Reset your Bills & Stocks password',
            html: `<p>Click <a href="${resetUrl}">here</a> to reset your password. Valid for 1 hour.</p>`,
        });
    }
    res.json({ ok: true, message: 'If that email exists, a password reset link has been sent.' });
});
authRouter.post('/reset-password', async (req, res) => {
    const schema = z.object({
        token: z.string().min(10),
        password: z.string().min(8),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid token or password (min 8 chars)' });
        return;
    }
    const user = await prisma.user.findFirst({
        where: {
            resetPasswordToken: sha256(parsed.data.token),
            resetPasswordExpiresAt: { gt: new Date() },
            deletedAt: null,
        },
    });
    if (!user) {
        res.status(400).json({ error: 'Reset token is invalid or expired' });
        return;
    }
    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.user.update({
        where: { id: user.id },
        data: {
            passwordHash,
            resetPasswordToken: null,
            resetPasswordExpiresAt: null,
        },
    });
    res.json({ ok: true, message: 'Password updated successfully' });
});
