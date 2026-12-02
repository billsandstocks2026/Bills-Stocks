import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { verifyCashfreeSignature } from '../server/lib/payments/cashfreeProvider';
import { applyCouponDiscount, calculatePlatformGst, checkPlanLimit } from '../server/lib/billing';
import { prisma } from '../server/lib/prisma';
import { createApp } from '../server/app';

async function invokeWebhook(
  app: ReturnType<typeof createApp>,
  rawBody: string,
  headers: Record<string, string>
): Promise<{ status: number; body: any }> {
  return new Promise((resolve) => {
    const req: any = new EventEmitter();
    req.method = 'POST';
    req.url = '/api/webhooks/cashfree';
    req.originalUrl = '/api/webhooks/cashfree';
    req.headers = Object.fromEntries(
      Object.entries({ 'content-type': 'application/json', ...headers }).map(([k, v]) => [
        k.toLowerCase(),
        v,
      ])
    );
    req.rawBody = rawBody;
    req.body = JSON.parse(rawBody);
    req._body = true;
    req.ip = '127.0.0.1';
    req.socket = { remoteAddress: '127.0.0.1' };
    req.cookies = {};

    const chunks: Buffer[] = [];
    const resHeaders: Record<string, any> = {};
    const res: any = new EventEmitter();
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (k: string, v: any) => {
      resHeaders[k.toLowerCase()] = v;
      return res;
    };
    res.getHeader = (k: string) => resHeaders[k.toLowerCase()];
    res.removeHeader = (k: string) => delete resHeaders[k.toLowerCase()];
    res.writeHead = (code: number) => {
      res.statusCode = code;
      return res;
    };
    res.write = (chunk: any) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    };
    res.end = (chunk?: any) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      const raw = Buffer.concat(chunks).toString('utf8');
      resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : {} });
      return res;
    };
    res.status = (code: number) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data: any) => res.end(JSON.stringify(data));
    res.send = (data: any) => res.end(data);

    (app as any).handle(req, res);
  });
}

describe('Phase 5: Cashfree Webhooks, GST, Coupons & Plan Limits', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('verifies Cashfree HMAC-SHA256 webhook signature on rawBody + timestamp', () => {
    const secret = 'test_cf_secret_key_123';
    const ts = String(Math.floor(Date.now() / 1000));
    const rawBody = JSON.stringify({ event_id: 'evt_1', type: 'PAYMENT_SUCCESS_WEBHOOK' });
    const sig = crypto.createHmac('sha256', secret).update(`${ts}${rawBody}`).digest('base64');

    expect(verifyCashfreeSignature(rawBody, ts, sig, secret)).toBe(true);
    expect(verifyCashfreeSignature(`${rawBody} `, ts, sig, secret)).toBe(false);
    expect(verifyCashfreeSignature(rawBody, '1000', sig, secret)).toBe(false);
  });

  it('skips duplicate webhook events idempotently', async () => {
    const secret = 'cf_wh_secret';
    process.env.CASHFREE_SECRET_KEY = secret;
    vi.spyOn(prisma.platformSetting, 'findMany').mockResolvedValue([]);
    vi.spyOn(prisma.webhookEvent, 'findUnique').mockResolvedValueOnce({
      id: 'existing-evt',
      eventId: 'evt_dup_1',
    } as any);

    const ts = String(Math.floor(Date.now() / 1000));
    const rawBody = JSON.stringify({ event_id: 'evt_dup_1', type: 'PAYMENT_SUCCESS_WEBHOOK' });
    const sig = crypto.createHmac('sha256', secret).update(`${ts}${rawBody}`).digest('base64');

    const app = createApp();
    const res = await invokeWebhook(app, rawBody, {
      'x-webhook-timestamp': ts,
      'x-webhook-signature': sig,
    });

    expect(res.status).toBe(200);
    expect(res.body.duplicate).toBe(true);
  });

  it('computes 18% GST as CGST+SGST for intra-state and IGST for inter-state', () => {
    const intra = calculatePlatformGst(1000, '29', '29', 18);
    expect(intra.cgst).toBe(90);
    expect(intra.sgst).toBe(90);
    expect(intra.igst).toBe(0);
    expect(intra.totalAmount).toBe(1180);

    const inter = calculatePlatformGst(1000, '29', '27', 18);
    expect(inter.cgst).toBe(0);
    expect(inter.sgst).toBe(0);
    expect(inter.igst).toBe(180);
    expect(inter.totalAmount).toBe(1180);
  });

  it('applies percentage (with max cap) and fixed coupons accurately', () => {
    expect(
      applyCouponDiscount(1000, { discountType: 'PERCENT', discountValue: 20, maxDiscount: 150 })
    ).toBe(150);
    expect(
      applyCouponDiscount(1000, { discountType: 'FIXED', discountValue: 250 })
    ).toBe(250);
  });

  it('blocks creating 501st product on Starter plan', async () => {
    const TENANT_ID = '44444444-4444-4444-4444-444444444444';
    vi.spyOn(prisma.tenant, 'findUnique').mockResolvedValueOnce({
      id: TENANT_ID,
      category: { code: 'retail', modules: [] },
      tenantModules: [],
      subscriptions: [{ plan: { code: 'starter', features: [] } }],
    } as any);
    vi.spyOn(prisma.product, 'count').mockResolvedValueOnce(500);

    const check = await checkPlanLimit(TENANT_ID, 'products');
    expect(check.allowed).toBe(false);
    expect(check.limit).toBe(500);
    expect(check.current).toBe(500);
  });
});
