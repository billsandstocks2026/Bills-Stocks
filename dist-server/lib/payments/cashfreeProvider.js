import crypto from 'node:crypto';
import { prisma } from '../prisma.js';
import { decryptSecret } from '../security.js';
export async function loadCashfreeConfig() {
    const settings = await prisma.platformSetting
        .findMany({
        where: { key: { in: ['cashfree_env', 'cashfree_app_id', 'cashfree_secret_key'] } },
    })
        .catch(() => []);
    const map = new Map(settings.map((s) => [s.key, s]));
    const envVal = map.get('cashfree_env')?.valueEncrypted ||
        (process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox');
    const appIdEnc = map.get('cashfree_app_id');
    const secretEnc = map.get('cashfree_secret_key');
    const appId = appIdEnc
        ? (appIdEnc.isSecret ? decryptSecret(appIdEnc.valueEncrypted) : appIdEnc.valueEncrypted)
        : process.env.CASHFREE_APP_ID || '';
    const secretKey = secretEnc
        ? (secretEnc.isSecret ? decryptSecret(secretEnc.valueEncrypted) : secretEnc.valueEncrypted)
        : process.env.CASHFREE_SECRET_KEY || '';
    // Auto-align environment with key prefix if mismatched (prod vs test)
    let resolvedEnv = envVal;
    if (secretKey.startsWith('cfsk_ma_prod_'))
        resolvedEnv = 'production';
    else if (secretKey.startsWith('cfsk_ma_test_'))
        resolvedEnv = 'sandbox';
    return {
        env: resolvedEnv,
        appId,
        secretKey,
        apiVersion: process.env.CASHFREE_API_VERSION || '2025-01-01',
    };
}
export function verifyCashfreeSignature(rawBody, timestamp, receivedSignature, secretKey, maxAgeSeconds = 300) {
    if (!rawBody || !timestamp || !receivedSignature || !secretKey) {
        return false;
    }
    // Reject stale timestamps (> 5 mins old)
    const tsNum = Number(timestamp);
    if (!Number.isNaN(tsNum)) {
        const tsMs = tsNum > 1e12 ? tsNum : tsNum * 1000;
        if (Math.abs(Date.now() - tsMs) > maxAgeSeconds * 1000) {
            return false;
        }
    }
    const signedPayload = `${timestamp}${rawBody}`;
    const computed = crypto
        .createHmac('sha256', secretKey)
        .update(signedPayload)
        .digest('base64');
    const a = Buffer.from(computed);
    const b = Buffer.from(receivedSignature);
    if (a.length !== b.length)
        return false;
    return crypto.timingSafeEqual(a, b);
}
export class CashfreeProvider {
    name = 'cashfree';
    config;
    constructor(config) {
        this.config = config;
    }
    get baseUrl() {
        return this.config.env === 'production'
            ? 'https://api.cashfree.com/pg'
            : 'https://sandbox.cashfree.com/pg';
    }
    headers() {
        return {
            'Content-Type': 'application/json',
            'x-api-version': this.config.apiVersion,
            'x-client-id': this.config.appId,
            'x-client-secret': this.config.secretKey,
        };
    }
    async createOrder(input) {
        const orderMeta = {};
        if (this.config.env === 'sandbox' || input.returnUrl.startsWith('https://')) {
            orderMeta.return_url = input.returnUrl;
        }
        if (this.config.env === 'sandbox' || input.notifyUrl.startsWith('https://')) {
            orderMeta.notify_url = input.notifyUrl;
        }
        const res = await fetch(`${this.baseUrl}/orders`, {
            method: 'POST',
            headers: this.headers(),
            body: JSON.stringify({
                order_id: input.orderId,
                order_amount: Number(input.amountInr.toFixed(2)),
                order_currency: 'INR',
                customer_details: {
                    customer_id: input.customerId,
                    customer_name: input.customerName,
                    customer_email: input.customerEmail,
                    customer_phone: input.customerPhone,
                },
                ...(Object.keys(orderMeta).length > 0 ? { order_meta: orderMeta } : {}),
            }),
        });
        const data = (await res.json());
        if (!res.ok) {
            throw new Error(data.message || 'Cashfree createOrder failed');
        }
        return {
            providerOrderId: String(data.order_id || input.orderId),
            paymentSessionId: String(data.payment_session_id),
            orderStatus: String(data.order_status || 'ACTIVE'),
        };
    }
    async createSubscription(input) {
        // Ensure plan exists in Cashfree (idempotent attempt)
        await fetch(`${this.baseUrl}/plans`, {
            method: 'POST',
            headers: this.headers(),
            body: JSON.stringify({
                plan_id: input.planId,
                plan_name: input.planName,
                plan_type: 'PERIODIC',
                plan_currency: 'INR',
                plan_recurring_amount: Number(input.amountInr.toFixed(2)),
                plan_max_amount: Number((input.amountInr * 2).toFixed(2)),
                plan_intervals: 1,
                plan_interval_type: input.intervalType,
            }),
        }).catch(() => { });
        const res = await fetch(`${this.baseUrl}/subscriptions`, {
            method: 'POST',
            headers: this.headers(),
            body: JSON.stringify({
                subscription_id: input.subscriptionId,
                customer_details: {
                    customer_name: input.customerName,
                    customer_email: input.customerEmail,
                    customer_phone: input.customerPhone,
                },
                plan_details: {
                    plan_id: input.planId,
                },
                authorization_details: {
                    authorization_amount: 1,
                    authorization_amount_refund: true,
                    payment_methods: ['upi', 'enach', 'card'],
                },
                subscription_meta: {
                    return_url: input.returnUrl,
                    notification_channel: ['EMAIL', 'SMS'],
                },
            }),
        });
        const data = (await res.json());
        if (!res.ok) {
            throw new Error(data.message || 'Cashfree createSubscription failed');
        }
        return {
            providerSubscriptionId: String(data.subscription_id || input.subscriptionId),
            authLink: String(data.authorization_details?.authorization_url || data.auth_link || ''),
            status: String(data.subscription_status || 'INITIALIZED'),
        };
    }
    async cancelSubscription(providerSubscriptionId) {
        const res = await fetch(`${this.baseUrl}/subscriptions/${providerSubscriptionId}/manage`, {
            method: 'POST',
            headers: this.headers(),
            body: JSON.stringify({ action: 'CANCEL' }),
        });
        const data = (await res.json());
        if (!res.ok) {
            throw new Error(data.message || 'Cashfree cancelSubscription failed');
        }
        return { status: String(data.subscription_status || 'CANCELLED') };
    }
    verifyWebhook(input) {
        return verifyCashfreeSignature(input.rawBody, input.timestamp, input.signature, this.config.secretKey);
    }
    async refund(input) {
        const res = await fetch(`${this.baseUrl}/orders/${input.orderId}/refunds`, {
            method: 'POST',
            headers: this.headers(),
            body: JSON.stringify({
                refund_amount: Number(input.amountInr.toFixed(2)),
                refund_id: input.refundId,
                refund_note: input.note || 'Platform refund',
            }),
        });
        const data = (await res.json());
        if (!res.ok) {
            throw new Error(data.message || 'Cashfree refund failed');
        }
        return {
            refundId: String(data.refund_id || input.refundId),
            status: String(data.refund_status || 'PENDING'),
        };
    }
    async fetchPayment(orderId) {
        const res = await fetch(`${this.baseUrl}/orders/${orderId}`, {
            method: 'GET',
            headers: this.headers(),
        });
        const data = (await res.json());
        if (!res.ok) {
            throw new Error(data.message || 'Cashfree fetchPayment failed');
        }
        return {
            orderId: String(data.order_id || orderId),
            orderStatus: String(data.order_status || 'ACTIVE'),
            amountInr: Number(data.order_amount || 0),
        };
    }
}
export async function getPaymentProvider() {
    const cfg = await loadCashfreeConfig();
    return new CashfreeProvider(cfg);
}
