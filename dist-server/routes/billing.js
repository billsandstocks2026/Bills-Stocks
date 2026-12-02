import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { PLANS_CATALOG } from '../lib/catalog.js';
import { applyCouponDiscount, calculatePlatformGst, checkPlanLimit, generatePlatformInvoiceForPayment, } from '../lib/billing.js';
import { getPaymentProvider, loadCashfreeConfig } from '../lib/payments/cashfreeProvider.js';
import { env } from '../lib/env.js';
import { authenticate, requireRole, requireTenantScope, } from '../middleware/auth.js';
export const billingRouter = Router();
billingRouter.use(authenticate, requireTenantScope);
billingRouter.get('/summary', async (req, res) => {
    const tenant = await prisma.tenant.findUnique({
        where: { id: req.tenantId },
        include: {
            subscriptions: {
                orderBy: { createdAt: 'desc' },
                take: 1,
                include: { plan: true },
            },
            payments: {
                orderBy: { createdAt: 'desc' },
                take: 25,
                include: { platformInvoice: true },
            },
        },
    });
    const [productsUsage, usersUsage, companiesUsage, billsUsage] = await Promise.all([
        checkPlanLimit(req.tenantId, 'products'),
        checkPlanLimit(req.tenantId, 'users'),
        checkPlanLimit(req.tenantId, 'companies'),
        checkPlanLimit(req.tenantId, 'bills_per_month'),
    ]);
    res.json({
        tenant: {
            id: tenant?.id,
            name: tenant?.name,
            status: tenant?.status,
            trialStart: tenant?.trialStart,
            trialEnd: tenant?.trialEnd,
            graceEnd: tenant?.graceEnd,
        },
        subscription: tenant?.subscriptions?.[0] || null,
        payments: tenant?.payments || [],
        usage: {
            products: productsUsage,
            users: usersUsage,
            companies: companiesUsage,
            billsPerMonth: billsUsage,
        },
    });
});
const checkoutSchema = z.object({
    planCode: z.enum(['starter', 'business', 'enterprise']),
    billingCycle: z.enum(['MONTHLY', 'YEARLY', 'ONE_TIME']),
    couponCode: z.string().optional(),
});
billingRouter.post('/checkout', requireRole('OWNER'), async (req, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid checkout request', details: parsed.error.flatten() });
        return;
    }
    const { planCode, billingCycle, couponCode } = parsed.data;
    const tenant = await prisma.tenant.findUnique({ where: { id: req.tenantId } });
    if (!tenant) {
        res.status(404).json({ error: 'Tenant not found' });
        return;
    }
    const planDef = PLANS_CATALOG.find((p) => p.code === planCode);
    let dbPlan = await prisma.plan.findUnique({
        where: { code: planCode },
        include: { prices: true },
    });
    if (!dbPlan) {
        dbPlan = await prisma.plan.create({
            data: { code: planDef.code, name: planDef.name, description: planDef.description },
            include: { prices: true },
        });
    }
    const dbPriceRow = dbPlan.prices.find((pr) => pr.billingCycle === billingCycle);
    const basePrice = dbPriceRow ? Number(dbPriceRow.amountInr) : planDef.prices[billingCycle];
    let couponRecord = null;
    let discountAmount = 0;
    if (couponCode && couponCode.trim()) {
        couponRecord = await prisma.coupon.findUnique({
            where: { code: couponCode.trim().toUpperCase() },
        });
        if (!couponRecord || !couponRecord.isActive) {
            res.status(400).json({ error: 'Invalid or inactive coupon code' });
            return;
        }
        if (couponRecord.validUntil && couponRecord.validUntil < new Date()) {
            res.status(400).json({ error: 'Coupon has expired' });
            return;
        }
        if (couponRecord.usageLimit && couponRecord.usedCount >= couponRecord.usageLimit) {
            res.status(400).json({ error: 'Coupon usage limit reached' });
            return;
        }
        discountAmount = applyCouponDiscount(basePrice, {
            discountType: couponRecord.discountType,
            discountValue: Number(couponRecord.discountValue),
            maxDiscount: couponRecord.maxDiscount ? Number(couponRecord.maxDiscount) : null,
        });
    }
    const taxable = Math.max(0, basePrice - discountAmount);
    const gst = calculatePlatformGst(taxable, '29', tenant.stateCode || '29', Number(dbPlan.gstPercent || 18));
    const payment = await prisma.payment.create({
        data: {
            tenantId: tenant.id,
            couponId: couponRecord?.id ?? null,
            provider: 'cashfree',
            amountSubtotal: basePrice,
            discountAmount,
            gstAmount: gst.cgst + gst.sgst + gst.igst,
            amountTotal: gst.totalAmount,
            currency: 'INR',
            status: 'PENDING',
        },
    });
    const cfCfg = await loadCashfreeConfig();
    const provider = await getPaymentProvider();
    const returnUrl = `${env.APP_URL}/plan?order_id=${payment.id}&plan=${planCode}&cycle=${billingCycle}`;
    const notifyUrl = `${env.APP_URL}/api/webhooks/cashfree`;
    if (billingCycle !== 'ONE_TIME') {
        try {
            const sub = await provider.createSubscription({
                subscriptionId: `sub_${payment.id.replace(/-/g, '').slice(0, 20)}`,
                planId: `bs_${planCode}_${billingCycle.toLowerCase()}`,
                planName: `Bills & Stocks ${dbPlan.name} (${billingCycle})`,
                amountInr: gst.totalAmount,
                intervalType: billingCycle === 'YEARLY' ? 'YEAR' : 'MONTH',
                customerName: tenant.ownerName,
                customerEmail: tenant.email,
                customerPhone: tenant.mobile,
                returnUrl,
            });
            if (sub.authLink) {
                res.json({
                    mode: 'SUBSCRIPTION',
                    cashfreeEnv: cfCfg.env,
                    paymentId: payment.id,
                    providerSubscriptionId: sub.providerSubscriptionId,
                    authLink: sub.authLink,
                    amountBreakdown: gst,
                    discountAmount,
                });
                return;
            }
        }
        catch {
            // Fallback to standard Cashfree Order checkout if Subscriptions API is not enabled
        }
    }
    const order = await provider.createOrder({
        orderId: payment.id,
        amountInr: gst.totalAmount,
        customerId: tenant.id,
        customerName: tenant.ownerName,
        customerEmail: tenant.email,
        customerPhone: tenant.mobile,
        returnUrl,
        notifyUrl,
    });
    await prisma.payment.update({
        where: { id: payment.id },
        data: {
            providerOrderId: order.providerOrderId,
            paymentSessionId: order.paymentSessionId,
        },
    });
    res.json({
        mode: 'ORDER',
        cashfreeEnv: cfCfg.env,
        paymentId: payment.id,
        paymentSessionId: order.paymentSessionId,
        amountBreakdown: gst,
        discountAmount,
    });
});
billingRouter.post('/verify-order', requireRole('OWNER'), async (req, res) => {
    const schema = z.object({
        orderId: z.string().uuid(),
        planCode: z.enum(['starter', 'business', 'enterprise']).optional(),
        billingCycle: z.enum(['MONTHLY', 'YEARLY', 'ONE_TIME']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid orderId' });
        return;
    }
    const payment = await prisma.payment.findFirst({
        where: { id: parsed.data.orderId, tenantId: req.tenantId },
    });
    if (!payment) {
        res.status(404).json({ error: 'Payment record not found' });
        return;
    }
    const provider = await getPaymentProvider();
    const statusRes = await provider.fetchPayment(payment.providerOrderId || payment.id);
    if (statusRes.orderStatus !== 'PAID') {
        res.json({ status: statusRes.orderStatus, activated: false });
        return;
    }
    const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'SUCCESS', paidAt: new Date(), paymentMode: statusRes.paymentMode || 'cashfree' },
    });
    await prisma.tenant.update({
        where: { id: req.tenantId },
        data: { status: 'ACTIVE', graceEnd: null },
    });
    const invoice = await generatePlatformInvoiceForPayment(updated.id);
    res.json({ status: 'PAID', activated: true, invoice });
});
billingRouter.post('/cancel', requireRole('OWNER'), async (req, res) => {
    const sub = await prisma.subscription.findFirst({
        where: { tenantId: req.tenantId },
        orderBy: { createdAt: 'desc' },
    });
    if (!sub) {
        res.status(404).json({ error: 'No active subscription found' });
        return;
    }
    if (sub.providerSubscriptionId) {
        const provider = await getPaymentProvider();
        await provider.cancelSubscription(sub.providerSubscriptionId).catch(() => { });
    }
    await prisma.subscription.update({
        where: { id: sub.id },
        data: { cancelAtPeriodEnd: true },
    });
    res.json({ ok: true, message: 'Subscription will cancel at the end of the current period.' });
});
