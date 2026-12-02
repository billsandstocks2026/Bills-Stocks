import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { loadCashfreeConfig, verifyCashfreeSignature } from '../lib/payments/cashfreeProvider.js';
import { generatePlatformInvoiceForPayment } from '../lib/billing.js';
export const webhooksRouter = Router();
export async function handleCashfreeWebhook(req, res) {
    const signature = String(req.headers['x-webhook-signature'] || '');
    const timestamp = String(req.headers['x-webhook-timestamp'] || '');
    const rawBody = req.rawBody ?? (typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    const cfg = await loadCashfreeConfig();
    const isValid = verifyCashfreeSignature(rawBody, timestamp, signature, cfg.secretKey);
    if (!isValid) {
        res.status(400).json({ error: 'Invalid webhook signature or expired timestamp' });
        return;
    }
    let payload;
    try {
        payload = typeof req.body === 'object' && req.body !== null ? req.body : JSON.parse(rawBody);
    }
    catch {
        res.status(400).json({ error: 'Malformed JSON payload' });
        return;
    }
    const eventType = String(payload.type || 'UNKNOWN');
    const eventId = String(payload.event_id ||
        `${eventType}_${payload.data?.order?.order_id || payload.data?.subscription?.subscription_id || timestamp}`);
    // Idempotency check
    const existing = await prisma.webhookEvent.findUnique({ where: { eventId } });
    if (existing) {
        res.status(200).json({ ok: true, duplicate: true });
        return;
    }
    await prisma.webhookEvent.create({
        data: {
            provider: 'cashfree',
            eventId,
            eventType,
            payload,
            signatureValid: true,
            status: 'RECEIVED',
        },
    });
    // Respond 200 quickly after recording event; process state update
    try {
        const orderId = payload.data?.order?.order_id;
        const cfPaymentId = payload.data?.payment?.cf_payment_id;
        const paymentMethod = payload.data?.payment?.payment_group;
        if (eventType === 'PAYMENT_SUCCESS_WEBHOOK' && orderId) {
            const payment = await prisma.payment.findFirst({
                where: { OR: [{ id: orderId }, { providerOrderId: orderId }] },
            });
            if (payment && payment.status !== 'SUCCESS') {
                await prisma.payment.update({
                    where: { id: payment.id },
                    data: {
                        status: 'SUCCESS',
                        providerPaymentId: cfPaymentId ? String(cfPaymentId) : null,
                        paymentMode: paymentMethod ? String(paymentMethod) : 'cashfree',
                        paidAt: new Date(),
                    },
                });
                await prisma.tenant.update({
                    where: { id: payment.tenantId },
                    data: { status: 'ACTIVE', graceEnd: null },
                });
                await generatePlatformInvoiceForPayment(payment.id).catch(() => { });
            }
        }
        else if (eventType === 'PAYMENT_FAILED_WEBHOOK' && orderId) {
            await prisma.payment.updateMany({
                where: { OR: [{ id: orderId }, { providerOrderId: orderId }] },
                data: { status: 'FAILED' },
            });
        }
        else if (eventType === 'PAYMENT_USER_DROPPED_WEBHOOK' && orderId) {
            await prisma.payment.updateMany({
                where: { OR: [{ id: orderId }, { providerOrderId: orderId }] },
                data: { status: 'DROPPED' },
            });
        }
        else if (eventType === 'SUBSCRIPTION_PAYMENT_FAILED') {
            const subId = payload.data?.subscription_id || payload.data?.subscription?.subscription_id;
            if (subId) {
                const sub = await prisma.subscription.findFirst({
                    where: { providerSubscriptionId: String(subId) },
                });
                if (sub) {
                    const graceEnd = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
                    await prisma.subscription.update({ where: { id: sub.id }, data: { status: 'GRACE' } });
                    await prisma.tenant.update({
                        where: { id: sub.tenantId },
                        data: { status: 'GRACE', graceEnd },
                    });
                }
            }
        }
        else if (eventType === 'SUBSCRIPTION_STATUS_CHANGED') {
            const subId = payload.data?.subscription_id || payload.data?.subscription?.subscription_id;
            const cfStatus = String(payload.data?.subscription_status || '').toUpperCase();
            if (subId) {
                const mapped = cfStatus === 'ACTIVE'
                    ? 'ACTIVE'
                    : cfStatus === 'CANCELLED'
                        ? 'CANCELLED'
                        : cfStatus === 'EXPIRED'
                            ? 'EXPIRED'
                            : 'PAST_DUE';
                const sub = await prisma.subscription.findFirst({
                    where: { providerSubscriptionId: String(subId) },
                });
                if (sub) {
                    await prisma.subscription.update({ where: { id: sub.id }, data: { status: mapped } });
                    await prisma.tenant.update({ where: { id: sub.tenantId }, data: { status: mapped } });
                }
            }
        }
        await prisma.webhookEvent.update({
            where: { eventId },
            data: { status: 'PROCESSED', processedAt: new Date() },
        });
    }
    catch (err) {
        await prisma.webhookEvent.update({
            where: { eventId },
            data: { status: 'FAILED', errorMessage: err?.message || 'Processing error' },
        });
    }
    res.status(200).json({ ok: true });
}
webhooksRouter.post('/cashfree', handleCashfreeWebhook);
