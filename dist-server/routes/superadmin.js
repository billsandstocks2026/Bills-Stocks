import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { encryptSecret, hashPassword, signAccessToken } from '../lib/security.js';
import { BUSINESS_CATEGORIES, PLANS_CATALOG } from '../lib/catalog.js';
import { generatePlatformInvoiceForPayment } from '../lib/billing.js';
import { getPaymentProvider } from '../lib/payments/cashfreeProvider.js';
import { authenticate, requireSuperAdmin, } from '../middleware/auth.js';
export const superadminRouter = Router();
superadminRouter.use(authenticate, requireSuperAdmin);
async function logSuperAdminAction(req, action, entity, entityId, tenantId, metadata = {}) {
    await prisma.auditLog
        .create({
        data: {
            actorId: req.auth.sub,
            actorRole: req.auth.role,
            tenantId: tenantId ?? null,
            action,
            entity,
            entityId: entityId ?? null,
            metadata,
            ipAddress: req.ip || null,
            userAgent: req.headers['user-agent'] || null,
        },
    })
        .catch(() => { });
}
// 1. Dashboard KPIs & Charts
superadminRouter.get('/dashboard', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const totalTenants = await prisma.tenant.count({ where: { deletedAt: null } });
    const activeTenants = await prisma.tenant.count({ where: { status: 'ACTIVE', deletedAt: null } });
    const trialTenants = await prisma.tenant.count({ where: { status: 'TRIALING', deletedAt: null } });
    const expiredTenants = await prisma.tenant.count({ where: { status: 'EXPIRED', deletedAt: null } });
    const churnedTenants = await prisma.tenant.count({ where: { status: 'CANCELLED', deletedAt: null } });
    const todaySignups = await prisma.tenant.count({ where: { createdAt: { gte: startOfToday }, deletedAt: null } });
    const failedPayments = await prisma.payment.count({ where: { status: 'FAILED' } });
    const monthPayments = await prisma.payment.aggregate({
        where: { status: 'SUCCESS', paidAt: { gte: startOfMonth } },
        _sum: { amountTotal: true },
    });
    const expiringTrials = await prisma.tenant.findMany({
        where: { status: 'TRIALING', trialEnd: { lte: in7Days, gte: now }, deletedAt: null },
        take: 10,
        orderBy: { trialEnd: 'asc' },
    });
    const recentSignups = await prisma.tenant.findMany({
        where: { deletedAt: null },
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { category: true },
    });
    const recentPayments = await prisma.payment.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { tenant: { select: { name: true } } },
    });
    const openTickets = await prisma.supportTicket.findMany({
        where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { tenant: { select: { name: true } } },
    });
    const activeSubs = await prisma.subscription.findMany({
        where: { status: 'ACTIVE' },
        include: { plan: { include: { prices: true } } },
    });
    const allSubs = await prisma.subscription.findMany({
        include: { plan: { select: { name: true } } },
    });
    const sixMonthPayments = await prisma.payment.findMany({
        where: { status: 'SUCCESS', paidAt: { gte: sixMonthsAgo } },
        select: { amountTotal: true, paidAt: true, createdAt: true },
    });
    let mrr = 0;
    for (const s of activeSubs) {
        const priceRow = s.plan.prices.find((p) => p.billingCycle === s.billingCycle);
        const amt = priceRow ? Number(priceRow.amountInr) : 999;
        if (s.billingCycle === 'MONTHLY')
            mrr += amt;
        else if (s.billingCycle === 'YEARLY')
            mrr += amt / 12;
    }
    // Real 6-month revenue trend
    const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const revenueBuckets = new Map();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        revenueBuckets.set(key, 0);
    }
    for (const p of sixMonthPayments) {
        const dt = p.paidAt || p.createdAt;
        const key = `${dt.getFullYear()}-${dt.getMonth()}`;
        if (revenueBuckets.has(key)) {
            revenueBuckets.set(key, (revenueBuckets.get(key) || 0) + Number(p.amountTotal || 0));
        }
    }
    const revenueSeries = Array.from(revenueBuckets.entries()).map(([key, revenue]) => {
        const monthIdx = Number(key.split('-')[1]);
        return { month: monthLabels[monthIdx], revenue: Math.round(revenue) };
    });
    // Real plan distribution
    const planCounts = new Map();
    for (const s of allSubs) {
        const pname = s.plan?.name || 'Other';
        planCounts.set(pname, (planCounts.get(pname) || 0) + 1);
    }
    const planDistribution = Array.from(planCounts.entries()).map(([name, value]) => ({ name, value }));
    res.json({
        kpis: {
            totalTenants,
            activeTenants,
            trialTenants,
            expiredTenants,
            churnedTenants,
            todaySignups,
            failedPayments,
            mrr: Math.round(mrr),
            arr: Math.round(mrr * 12),
            revenueThisMonth: Number(monthPayments._sum.amountTotal || 0),
        },
        revenueSeries,
        planDistribution,
        expiringTrials,
        recentSignups,
        recentPayments,
        openTickets,
    });
});
// 2. Tenants Management + Impersonation + Overrides
superadminRouter.get('/tenants', async (req, res) => {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const tenants = await prisma.tenant.findMany({
        where: {
            deletedAt: null,
            ...(status && status !== 'ALL' ? { status: status } : {}),
            ...(search
                ? {
                    OR: [
                        { name: { contains: search, mode: 'insensitive' } },
                        { email: { contains: search, mode: 'insensitive' } },
                        { mobile: { contains: search } },
                        { gstin: { contains: search, mode: 'insensitive' } },
                    ],
                }
                : {}),
        },
        include: {
            category: true,
            subscriptions: { take: 1, orderBy: { createdAt: 'desc' }, include: { plan: true } },
            _count: { select: { users: true, products: true, bills: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
    });
    res.json({ tenants });
});
superadminRouter.get('/tenants/:id', async (req, res) => {
    const tenant = await prisma.tenant.findUnique({
        where: { id: req.params.id },
        include: {
            category: true,
            users: { where: { deletedAt: null }, select: { id: true, fullName: true, email: true, role: true, isActive: true, lastLoginAt: true } },
            subscriptions: { orderBy: { createdAt: 'desc' }, include: { plan: true } },
            payments: { orderBy: { createdAt: 'desc' }, include: { platformInvoice: true } },
            tenantModules: true,
            supportTickets: { orderBy: { createdAt: 'desc' } },
            _count: { select: { products: true, bills: true, clients: true } },
        },
    });
    if (!tenant) {
        res.status(404).json({ error: 'Tenant not found' });
        return;
    }
    res.json({ tenant });
});
superadminRouter.post('/tenants/:id/extend-trial', async (req, res) => {
    const schema = z.object({ days: z.number().int().min(1).max(365) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid days' });
        return;
    }
    const tenant = await prisma.tenant.findUnique({ where: { id: req.params.id } });
    if (!tenant) {
        res.status(404).json({ error: 'Tenant not found' });
        return;
    }
    const baseDate = tenant.trialEnd && tenant.trialEnd > new Date() ? tenant.trialEnd : new Date();
    const nextEnd = new Date(baseDate.getTime() + parsed.data.days * 24 * 60 * 60 * 1000);
    const updated = await prisma.tenant.update({
        where: { id: tenant.id },
        data: {
            status: 'TRIALING',
            trialEnd: nextEnd,
            trialExtendedDays: { increment: parsed.data.days },
        },
    });
    await logSuperAdminAction(req, 'EXTEND_TRIAL', 'tenant', tenant.id, tenant.id, {
        days: parsed.data.days,
    });
    res.json({ tenant: updated });
});
superadminRouter.post('/tenants/:id/suspend', async (req, res) => {
    const schema = z.object({ suspended: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid payload' });
        return;
    }
    const updated = await prisma.tenant.update({
        where: { id: req.params.id },
        data: { status: parsed.data.suspended ? 'SUSPENDED' : 'ACTIVE' },
    });
    await logSuperAdminAction(req, parsed.data.suspended ? 'SUSPEND_TENANT' : 'ACTIVATE_TENANT', 'tenant', updated.id, updated.id);
    res.json({ tenant: updated });
});
superadminRouter.post('/tenants/:id/impersonate', async (req, res) => {
    const tenantId = String(req.params.id);
    const owner = await prisma.user.findFirst({
        where: { tenantId, role: 'OWNER', deletedAt: null },
    });
    if (!owner) {
        res.status(404).json({ error: 'Tenant owner not found' });
        return;
    }
    const impersonationToken = signAccessToken({
        sub: owner.id,
        email: owner.email,
        role: owner.role,
        tenantId: owner.tenantId,
        impersonatedBy: req.auth.sub,
    });
    await logSuperAdminAction(req, 'IMPERSONATE_TENANT', 'tenant', tenantId, tenantId, {
        targetUserId: owner.id,
    });
    res.json({
        accessToken: impersonationToken,
        user: {
            id: owner.id,
            fullName: owner.fullName,
            email: owner.email,
            role: 'admin',
            tenantId: owner.tenantId,
        },
    });
});
superadminRouter.put('/tenants/:id/modules', async (req, res) => {
    const tenantId = String(req.params.id);
    const schema = z.object({ moduleKey: z.string(), enabled: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid module override' });
        return;
    }
    const saved = await prisma.tenantModule.upsert({
        where: {
            tenantId_moduleKey: { tenantId, moduleKey: parsed.data.moduleKey },
        },
        create: {
            tenantId,
            moduleKey: parsed.data.moduleKey,
            enabled: parsed.data.enabled,
            source: 'SUPER_ADMIN_OVERRIDE',
            updatedBy: req.auth.sub,
        },
        update: {
            enabled: parsed.data.enabled,
            source: 'SUPER_ADMIN_OVERRIDE',
            updatedBy: req.auth.sub,
        },
    });
    await logSuperAdminAction(req, 'OVERRIDE_MODULE', 'tenant_module', saved.id, tenantId, parsed.data);
    res.json({ override: saved });
});
superadminRouter.delete('/tenants/:id', async (req, res) => {
    const retention = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await prisma.tenant.update({
        where: { id: req.params.id },
        data: { deletedAt: new Date(), status: 'CANCELLED', dataRetentionUntil: retention },
    });
    await logSuperAdminAction(req, 'SOFT_DELETE_TENANT', 'tenant', req.params.id, req.params.id);
    res.json({ ok: true });
});
// 3. Plans & Pricing (Read + Create + Edit + Delete)
async function ensurePlansSeeded() {
    const count = await prisma.plan.count();
    if (count > 0)
        return;
    for (let idx = 0; idx < PLANS_CATALOG.length; idx++) {
        const item = PLANS_CATALOG[idx];
        const plan = await prisma.plan.create({
            data: {
                code: item.code,
                name: item.name,
                description: item.description,
                isPopular: item.isPopular,
                isActive: true,
                sortOrder: idx,
                gstPercent: 18,
            },
        });
        for (const [cycle, amountInr] of Object.entries(item.prices)) {
            await prisma.planPrice.create({
                data: { planId: plan.id, billingCycle: cycle, amountInr },
            });
        }
        for (const [featureKey, featureValue] of Object.entries(item.features)) {
            await prisma.planFeature.create({
                data: { planId: plan.id, featureKey, featureValue: String(featureValue) },
            });
        }
    }
}
const planPayloadSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional().default(''),
    isPopular: z.boolean().default(false),
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().optional().default(0),
    gstPercent: z.number().min(0).max(28).default(18),
    prices: z.object({
        MONTHLY: z.number().nonnegative(),
        YEARLY: z.number().nonnegative(),
        ONE_TIME: z.number().nonnegative(),
        AMC_YEARLY: z.number().nonnegative(),
    }),
    features: z.record(z.string(), z.string()),
});
superadminRouter.get('/plans', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    await ensurePlansSeeded();
    const dbPlans = await prisma.plan.findMany({
        include: { prices: true, features: true },
        orderBy: { sortOrder: 'asc' },
    });
    res.json({ plans: dbPlans });
});
superadminRouter.post('/plans', async (req, res) => {
    const schema = planPayloadSchema.extend({
        code: z
            .string()
            .min(2)
            .max(40)
            .regex(/^[a-z0-9_-]+$/i, 'Plan code must contain only letters, numbers, - or _'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid plan payload', details: parsed.error.flatten() });
        return;
    }
    const code = parsed.data.code.trim().toLowerCase();
    const existing = await prisma.plan.findUnique({ where: { code } });
    if (existing) {
        res.status(409).json({ error: `Plan code "${code}" already exists` });
        return;
    }
    try {
        const plan = await prisma.plan.create({
            data: {
                code,
                name: parsed.data.name.trim(),
                description: parsed.data.description,
                isPopular: parsed.data.isPopular,
                isActive: parsed.data.isActive,
                sortOrder: parsed.data.sortOrder,
                gstPercent: parsed.data.gstPercent,
            },
        });
        await prisma.planPrice.createMany({
            data: Object.entries(parsed.data.prices).map(([cycle, amountInr]) => ({
                planId: plan.id,
                billingCycle: cycle,
                amountInr,
            })),
        });
        await prisma.planFeature.createMany({
            data: Object.entries(parsed.data.features).map(([featureKey, featureValue]) => ({
                planId: plan.id,
                featureKey,
                featureValue: String(featureValue),
            })),
        });
        await logSuperAdminAction(req, 'CREATE_PLAN', 'plan', plan.id, null, { code });
        const created = await prisma.plan.findUnique({
            where: { id: plan.id },
            include: { prices: true, features: true },
        });
        res.status(201).json({ plan: created });
    }
    catch (err) {
        console.error('Create plan DB error:', err);
        res.status(500).json({ error: err?.message || 'Failed to save plan to database' });
    }
});
superadminRouter.put('/plans/:code', async (req, res) => {
    const code = String(req.params.code).toLowerCase();
    const parsed = planPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid plan update payload', details: parsed.error.flatten() });
        return;
    }
    try {
        const plan = await prisma.plan.upsert({
            where: { code },
            create: {
                code,
                name: parsed.data.name.trim(),
                description: parsed.data.description,
                isPopular: parsed.data.isPopular,
                isActive: parsed.data.isActive,
                sortOrder: parsed.data.sortOrder,
                gstPercent: parsed.data.gstPercent,
            },
            update: {
                name: parsed.data.name.trim(),
                description: parsed.data.description,
                isPopular: parsed.data.isPopular,
                isActive: parsed.data.isActive,
                sortOrder: parsed.data.sortOrder,
                gstPercent: parsed.data.gstPercent,
            },
        });
        for (const [cycle, amountInr] of Object.entries(parsed.data.prices)) {
            await prisma.planPrice.upsert({
                where: { planId_billingCycle: { planId: plan.id, billingCycle: cycle } },
                create: { planId: plan.id, billingCycle: cycle, amountInr },
                update: { amountInr },
            });
        }
        for (const [featureKey, featureValue] of Object.entries(parsed.data.features)) {
            await prisma.planFeature.upsert({
                where: { planId_featureKey: { planId: plan.id, featureKey } },
                create: { planId: plan.id, featureKey, featureValue: String(featureValue) },
                update: { featureValue: String(featureValue) },
            });
        }
        await logSuperAdminAction(req, 'UPDATE_PLAN', 'plan', plan.id, null, { code });
        const updated = await prisma.plan.findUnique({
            where: { id: plan.id },
            include: { prices: true, features: true },
        });
        res.json({ plan: updated });
    }
    catch (err) {
        console.error('Update plan DB error:', err);
        res.status(500).json({ error: err?.message || 'Failed to update plan in database' });
    }
});
superadminRouter.post('/pull-from-db', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        await ensurePlansSeeded();
        const plans = await prisma.plan.findMany({
            include: { prices: true, features: true },
            orderBy: { sortOrder: 'asc' },
        });
        const categories = await prisma.businessCategory.findMany({
            include: { modules: true },
            orderBy: { sortOrder: 'asc' },
        });
        const tenants = await prisma.tenant.findMany({
            include: {
                subscriptions: { include: { plan: true }, take: 1, orderBy: { createdAt: 'desc' } },
                _count: { select: { users: true, companies: true, bills: true, products: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
        const usersCount = await prisma.user.count();
        const paymentsCount = await prisma.payment.count();
        res.json({
            syncedAt: new Date().toISOString(),
            plans,
            categories,
            tenants,
            counts: {
                plans: plans.length,
                categories: categories.length,
                tenants: tenants.length,
                users: usersCount,
                payments: paymentsCount,
            },
        });
    }
    catch (err) {
        console.error('Pull from DB error:', err);
        res.status(500).json({ error: err?.message || 'Failed to pull data from database' });
    }
});
superadminRouter.delete('/plans/:code', async (req, res) => {
    const code = String(req.params.code).toLowerCase();
    const plan = await prisma.plan.findUnique({ where: { code } });
    if (!plan) {
        res.status(404).json({ error: 'Plan not found' });
        return;
    }
    const subCount = await prisma.subscription.count({ where: { planId: plan.id } });
    if (subCount > 0) {
        res.status(400).json({
            error: `Cannot delete plan "${plan.name}" because ${subCount} subscription(s) reference it. Deactivate it instead.`,
        });
        return;
    }
    await prisma.plan.delete({ where: { id: plan.id } });
    await logSuperAdminAction(req, 'DELETE_PLAN', 'plan', plan.id, null, { code });
    res.json({ ok: true });
});
// 4. Coupons
superadminRouter.get('/coupons', async (_req, res) => {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ coupons });
});
superadminRouter.post('/coupons', async (req, res) => {
    const schema = z.object({
        code: z.string().min(2).max(40),
        discountType: z.enum(['PERCENT', 'FIXED']),
        discountValue: z.number().positive(),
        maxDiscount: z.number().positive().optional(),
        usageLimit: z.number().int().positive().optional(),
        validUntil: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid coupon payload' });
        return;
    }
    const coupon = await prisma.coupon.create({
        data: {
            code: parsed.data.code.trim().toUpperCase(),
            discountType: parsed.data.discountType,
            discountValue: parsed.data.discountValue,
            maxDiscount: parsed.data.maxDiscount ?? null,
            usageLimit: parsed.data.usageLimit ?? null,
            validUntil: parsed.data.validUntil ? new Date(parsed.data.validUntil) : null,
        },
    });
    await logSuperAdminAction(req, 'CREATE_COUPON', 'coupon', coupon.id, null, { code: coupon.code });
    res.status(201).json({ coupon });
});
// 5. Subscriptions
superadminRouter.get('/subscriptions', async (_req, res) => {
    const subscriptions = await prisma.subscription.findMany({
        include: { tenant: { select: { id: true, name: true, email: true } }, plan: true },
        orderBy: { createdAt: 'desc' },
        take: 200,
    });
    res.json({ subscriptions });
});
// 6. Payments, Offline Payments, Refunds & Webhooks
superadminRouter.get('/payments', async (_req, res) => {
    const payments = await prisma.payment.findMany({
        include: { tenant: { select: { id: true, name: true } }, platformInvoice: true },
        orderBy: { createdAt: 'desc' },
        take: 200,
    });
    res.json({ payments });
});
superadminRouter.post('/payments/offline', async (req, res) => {
    const schema = z.object({
        tenantId: z.string().uuid(),
        amountSubtotal: z.number().positive(),
        paymentMode: z.string().default('bank_transfer'),
        offlineReference: z.string().min(2),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid offline payment payload' });
        return;
    }
    const gst = Number((parsed.data.amountSubtotal * 0.18).toFixed(2));
    const payment = await prisma.payment.create({
        data: {
            tenantId: parsed.data.tenantId,
            provider: 'offline',
            amountSubtotal: parsed.data.amountSubtotal,
            gstAmount: gst,
            amountTotal: parsed.data.amountSubtotal + gst,
            paymentMode: parsed.data.paymentMode,
            status: 'SUCCESS',
            isOffline: true,
            offlineReference: parsed.data.offlineReference,
            paidAt: new Date(),
        },
    });
    await prisma.tenant.update({
        where: { id: parsed.data.tenantId },
        data: { status: 'ACTIVE', graceEnd: null },
    });
    const invoice = await generatePlatformInvoiceForPayment(payment.id);
    await logSuperAdminAction(req, 'RECORD_OFFLINE_PAYMENT', 'payment', payment.id, parsed.data.tenantId);
    res.status(201).json({ payment, invoice });
});
superadminRouter.post('/payments/:id/refund', async (req, res) => {
    const schema = z.object({ amountInr: z.number().positive(), note: z.string().optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid refund payload' });
        return;
    }
    const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
    if (!payment || payment.status !== 'SUCCESS') {
        res.status(400).json({ error: 'Only successful payments can be refunded' });
        return;
    }
    if (!payment.isOffline && payment.providerOrderId) {
        const provider = await getPaymentProvider();
        await provider.refund({
            orderId: payment.providerOrderId,
            refundId: `ref_${Date.now()}`,
            amountInr: parsed.data.amountInr,
            note: parsed.data.note,
        });
    }
    const totalRefunded = Number(payment.refundedAmount) + parsed.data.amountInr;
    const fullRefund = totalRefunded >= Number(payment.amountTotal);
    const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: {
            refundedAmount: totalRefunded,
            status: fullRefund ? 'REFUNDED' : 'PARTIAL_REFUND',
        },
    });
    await logSuperAdminAction(req, 'REFUND_PAYMENT', 'payment', payment.id, payment.tenantId, parsed.data);
    res.json({ payment: updated });
});
superadminRouter.get('/webhooks', async (_req, res) => {
    const events = await prisma.webhookEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ events });
});
// 7. Business Categories & Modules Matrix
superadminRouter.get('/categories', async (_req, res) => {
    const dbCats = await prisma.businessCategory.findMany({ include: { modules: true }, orderBy: { sortOrder: 'asc' } });
    res.json({ categories: dbCats.length ? dbCats : BUSINESS_CATEGORIES });
});
superadminRouter.put('/categories/:code/modules', async (req, res) => {
    const code = String(req.params.code);
    const schema = z.object({
        modules: z.record(z.string(), z.enum(['YES', 'NO', 'OPTIONAL'])),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid category modules payload' });
        return;
    }
    const catDef = BUSINESS_CATEGORIES.find((c) => c.code === code);
    const category = await prisma.businessCategory.upsert({
        where: { code },
        create: {
            code,
            name: catDef?.name || code,
            icon: catDef?.icon || 'Store',
            description: catDef?.description || '',
            customFieldsSchema: catDef?.customFields || [],
        },
        update: {},
    });
    for (const [moduleKey, accessLevel] of Object.entries(parsed.data.modules)) {
        await prisma.categoryModule.upsert({
            where: { categoryId_moduleKey: { categoryId: category.id, moduleKey } },
            create: { categoryId: category.id, moduleKey, accessLevel },
            update: { accessLevel },
        });
    }
    await logSuperAdminAction(req, 'UPDATE_CATEGORY_MODULES', 'business_category', category.id, null, {
        code,
    });
    const updated = await prisma.businessCategory.findUnique({
        where: { id: category.id },
        include: { modules: true },
    });
    res.json({ category: updated });
});
// 8. Feature Flags
superadminRouter.get('/feature-flags', async (_req, res) => {
    const flags = await prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
    res.json({ flags });
});
superadminRouter.put('/feature-flags/:key', async (req, res) => {
    const schema = z.object({ globalEnabled: z.boolean(), description: z.string().optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid flag payload' });
        return;
    }
    const flag = await prisma.featureFlag.upsert({
        where: { key: req.params.key },
        create: { key: req.params.key, globalEnabled: parsed.data.globalEnabled, description: parsed.data.description },
        update: { globalEnabled: parsed.data.globalEnabled, description: parsed.data.description },
    });
    await logSuperAdminAction(req, 'TOGGLE_FEATURE_FLAG', 'feature_flag', flag.id, null, parsed.data);
    res.json({ flag });
});
// 9. Support Tickets
superadminRouter.get('/tickets', async (_req, res) => {
    const tickets = await prisma.supportTicket.findMany({
        include: { tenant: { select: { name: true } }, messages: { orderBy: { createdAt: 'asc' } } },
        orderBy: { createdAt: 'desc' },
    });
    res.json({ tickets });
});
superadminRouter.post('/tickets/:id/reply', async (req, res) => {
    const ticketId = String(req.params.id);
    const schema = z.object({ message: z.string().min(1), status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING', 'RESOLVED', 'CLOSED']).optional() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid reply' });
        return;
    }
    const msg = await prisma.ticketMessage.create({
        data: {
            ticketId,
            senderId: req.auth.sub,
            senderType: 'SUPER_ADMIN',
            message: parsed.data.message,
        },
    });
    if (parsed.data.status) {
        await prisma.supportTicket.update({ where: { id: ticketId }, data: { status: parsed.data.status } });
    }
    res.status(201).json({ message: msg });
});
// 10. Announcements
superadminRouter.get('/announcements', async (_req, res) => {
    const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ announcements });
});
superadminRouter.post('/announcements', async (req, res) => {
    const schema = z.object({
        title: z.string().min(2),
        message: z.string().min(2),
        type: z.enum(['BANNER', 'MODAL']).default('BANNER'),
        severity: z.enum(['INFO', 'WARNING', 'CRITICAL']).default('INFO'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid announcement' });
        return;
    }
    const announcement = await prisma.announcement.create({ data: parsed.data });
    res.status(201).json({ announcement });
});
// 11. Email Templates
superadminRouter.get('/email-templates', async (_req, res) => {
    const templates = await prisma.emailTemplate.findMany({ orderBy: { key: 'asc' } });
    res.json({ templates });
});
superadminRouter.put('/email-templates/:key', async (req, res) => {
    const schema = z.object({ subject: z.string().min(1), bodyHtml: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid template' });
        return;
    }
    const template = await prisma.emailTemplate.upsert({
        where: { key: req.params.key },
        create: { key: req.params.key, ...parsed.data },
        update: parsed.data,
    });
    res.json({ template });
});
// 12. Platform Users & All Tenant Users (View, Create, Edit, Delete)
superadminRouter.get('/users', async (req, res) => {
    const search = String(req.query.search || '').trim();
    const role = String(req.query.role || '').trim();
    const tenantId = String(req.query.tenantId || '').trim();
    const status = String(req.query.status || '').trim();
    const where = {
        deletedAt: null,
        role: role && role !== 'ALL' ? role : { not: 'SUPER_ADMIN' },
        ...(tenantId ? { tenantId } : {}),
        ...(status === 'ACTIVE' ? { isActive: true } : status === 'INACTIVE' ? { isActive: false } : {}),
        ...(search
            ? {
                OR: [
                    { fullName: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    { mobile: { contains: search, mode: 'insensitive' } },
                    { tenant: { name: { contains: search, mode: 'insensitive' } } },
                ],
            }
            : {}),
    };
    const users = await prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 250,
        select: {
            id: true,
            tenantId: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
            twoFactorEnabled: true,
            emailVerifiedAt: true,
            lastLoginAt: true,
            createdAt: true,
            tenant: { select: { id: true, name: true, slug: true, status: true } },
        },
    });
    res.json({ users });
});
superadminRouter.get('/users/:id', async (req, res) => {
    const user = await prisma.user.findFirst({
        where: { id: String(req.params.id), deletedAt: null },
        select: {
            id: true,
            tenantId: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
            twoFactorEnabled: true,
            emailVerifiedAt: true,
            lastLoginAt: true,
            createdAt: true,
            updatedAt: true,
            tenant: { select: { id: true, name: true, slug: true, status: true } },
            loginHistory: { orderBy: { createdAt: 'desc' }, take: 20 },
        },
    });
    if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
    }
    res.json({ user });
});
superadminRouter.post('/tenants/:id/users', async (req, res) => {
    const tenantId = String(req.params.id);
    const schema = z.object({
        fullName: z.string().min(2),
        email: z.string().email(),
        mobile: z.string().optional().nullable(),
        password: z.string().min(8),
        role: z.enum(['OWNER', 'MANAGER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT']).default('CASHIER'),
        isActive: z.boolean().optional().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid user payload', details: parsed.error.flatten() });
        return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        res.status(409).json({ error: `Email "${email}" is already registered` });
        return;
    }
    const user = await prisma.user.create({
        data: {
            tenantId,
            fullName: parsed.data.fullName.trim(),
            email,
            mobile: parsed.data.mobile?.trim() || null,
            passwordHash: await hashPassword(parsed.data.password),
            role: parsed.data.role,
            isActive: parsed.data.isActive,
            emailVerifiedAt: new Date(),
        },
        select: {
            id: true,
            tenantId: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
            createdAt: true,
        },
    });
    await logSuperAdminAction(req, 'CREATE_TENANT_USER', 'user', user.id, tenantId, { email, role: user.role });
    res.status(201).json({ user });
});
superadminRouter.put('/users/:id', async (req, res) => {
    const id = String(req.params.id);
    const schema = z.object({
        fullName: z.string().min(2),
        email: z.string().email(),
        mobile: z.string().optional().nullable(),
        role: z.enum(['SUPER_ADMIN', 'OWNER', 'MANAGER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT', 'ADMIN', 'SUPERVISOR', 'STAFF']),
        isActive: z.boolean(),
        password: z.string().min(8).optional().or(z.literal('')),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid user update payload', details: parsed.error.flatten() });
        return;
    }
    const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
        res.status(404).json({ error: 'User not found' });
        return;
    }
    const nextEmail = parsed.data.email.trim().toLowerCase();
    if (nextEmail !== existing.email) {
        const dup = await prisma.user.findUnique({ where: { email: nextEmail } });
        if (dup && dup.id !== id) {
            res.status(409).json({ error: `Email "${nextEmail}" is already used by another user` });
            return;
        }
    }
    const updateData = {
        fullName: parsed.data.fullName.trim(),
        email: nextEmail,
        mobile: parsed.data.mobile?.trim() || null,
        role: parsed.data.role,
        isActive: parsed.data.isActive,
    };
    if (parsed.data.password && parsed.data.password.length >= 8) {
        updateData.passwordHash = await hashPassword(parsed.data.password);
    }
    const updated = await prisma.user.update({
        where: { id },
        data: updateData,
        select: {
            id: true,
            tenantId: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
            lastLoginAt: true,
            createdAt: true,
        },
    });
    await logSuperAdminAction(req, 'UPDATE_USER', 'user', id, existing.tenantId, {
        role: updated.role,
        isActive: updated.isActive,
        passwordReset: Boolean(parsed.data.password),
    });
    res.json({ user: updated });
});
superadminRouter.delete('/users/:id', async (req, res) => {
    const id = String(req.params.id);
    if (req.auth?.sub === id) {
        res.status(400).json({ error: 'You cannot delete your own active account' });
        return;
    }
    const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
        res.status(404).json({ error: 'User not found' });
        return;
    }
    await prisma.user.update({
        where: { id },
        data: { deletedAt: new Date(), isActive: false },
    });
    await logSuperAdminAction(req, 'DELETE_USER', 'user', id, existing.tenantId, { email: existing.email });
    res.json({ ok: true });
});
superadminRouter.get('/platform-users', async (_req, res) => {
    const users = await prisma.user.findMany({
        where: { role: 'SUPER_ADMIN', deletedAt: null },
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
            twoFactorEnabled: true,
            lastLoginAt: true,
            createdAt: true,
        },
    });
    res.json({ users });
});
superadminRouter.post('/platform-users', async (req, res) => {
    const schema = z.object({
        fullName: z.string().min(2),
        email: z.string().email(),
        mobile: z.string().optional().nullable(),
        password: z.string().min(8),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid user payload', details: parsed.error.flatten() });
        return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        res.status(409).json({ error: `Email "${email}" is already registered` });
        return;
    }
    const user = await prisma.user.create({
        data: {
            fullName: parsed.data.fullName.trim(),
            email,
            mobile: parsed.data.mobile?.trim() || null,
            passwordHash: await hashPassword(parsed.data.password),
            role: 'SUPER_ADMIN',
            isActive: true,
            emailVerifiedAt: new Date(),
        },
        select: { id: true, fullName: true, email: true, mobile: true, role: true, isActive: true, createdAt: true },
    });
    await logSuperAdminAction(req, 'CREATE_PLATFORM_USER', 'user', user.id);
    res.status(201).json({ user });
});
superadminRouter.put('/platform-users/:id', async (req, res) => {
    const id = String(req.params.id);
    const schema = z.object({
        fullName: z.string().min(2),
        email: z.string().email(),
        mobile: z.string().optional().nullable(),
        isActive: z.boolean(),
        password: z.string().min(8).optional().or(z.literal('')),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid platform user update payload' });
        return;
    }
    const existing = await prisma.user.findFirst({ where: { id, role: 'SUPER_ADMIN', deletedAt: null } });
    if (!existing) {
        res.status(404).json({ error: 'Platform user not found' });
        return;
    }
    const updateData = {
        fullName: parsed.data.fullName.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        mobile: parsed.data.mobile?.trim() || null,
        isActive: parsed.data.isActive,
    };
    if (parsed.data.password && parsed.data.password.length >= 8) {
        updateData.passwordHash = await hashPassword(parsed.data.password);
    }
    const user = await prisma.user.update({
        where: { id },
        data: updateData,
        select: { id: true, fullName: true, email: true, mobile: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
    });
    await logSuperAdminAction(req, 'UPDATE_PLATFORM_USER', 'user', id, null, { isActive: user.isActive });
    res.json({ user });
});
superadminRouter.delete('/platform-users/:id', async (req, res) => {
    const id = String(req.params.id);
    if (req.auth?.sub === id) {
        res.status(400).json({ error: 'You cannot delete your own active Super Admin account' });
        return;
    }
    const existing = await prisma.user.findFirst({ where: { id, role: 'SUPER_ADMIN', deletedAt: null } });
    if (!existing) {
        res.status(404).json({ error: 'Platform user not found' });
        return;
    }
    await prisma.user.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    await logSuperAdminAction(req, 'DELETE_PLATFORM_USER', 'user', id, null, { email: existing.email });
    res.json({ ok: true });
});
// 13. Audit Logs & Login History
superadminRouter.get('/audit-logs', async (_req, res) => {
    const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    res.json({ logs });
});
superadminRouter.get('/login-history', async (_req, res) => {
    const history = await prisma.loginHistory.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    res.json({ history });
});
// 14. Platform Settings (encrypted secrets)
superadminRouter.get('/settings', async (_req, res) => {
    const settings = await prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
    const sanitized = settings.map((s) => ({
        key: s.key,
        group: s.group,
        isSecret: s.isSecret,
        value: s.isSecret ? '••••••••' : s.valueEncrypted,
    }));
    res.json({ settings: sanitized });
});
superadminRouter.put('/settings', async (req, res) => {
    const schema = z.object({
        key: z.string().min(1),
        value: z.string(),
        isSecret: z.boolean().default(false),
        group: z.string().default('general'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid setting payload' });
        return;
    }
    const storedValue = parsed.data.isSecret ? encryptSecret(parsed.data.value) : parsed.data.value;
    await prisma.platformSetting.upsert({
        where: { key: parsed.data.key },
        create: {
            key: parsed.data.key,
            valueEncrypted: storedValue,
            isSecret: parsed.data.isSecret,
            group: parsed.data.group,
        },
        update: {
            valueEncrypted: storedValue,
            isSecret: parsed.data.isSecret,
            group: parsed.data.group,
        },
    });
    await logSuperAdminAction(req, 'UPDATE_PLATFORM_SETTING', 'platform_setting', parsed.data.key);
    res.json({ ok: true });
});
// 15. System Health
superadminRouter.get('/system-health', async (_req, res) => {
    let dbOk = true;
    try {
        await prisma.$queryRaw `SELECT 1`;
    }
    catch {
        dbOk = false;
    }
    res.json({
        database: dbOk ? 'healthy' : 'unreachable',
        uptimeSeconds: Math.round(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        nodeVersion: process.version,
    });
});
