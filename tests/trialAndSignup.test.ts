import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { computeTrialState, isValidGstin } from '../server/lib/catalog';
import { prisma } from '../server/lib/prisma';
import { createApp } from '../server/app';

async function invokeApp(
  app: ReturnType<typeof createApp>,
  method: string,
  url: string,
  body?: any
): Promise<{ status: number; body: any }> {
  return new Promise((resolve) => {
    const req: any = new EventEmitter();
    req.method = method.toUpperCase();
    req.url = url;
    req.originalUrl = url;
    req.headers = { 'content-type': 'application/json' };
    req.body = body;
    req._body = body !== undefined;
    req.ip = '127.0.0.1';
    req.socket = { remoteAddress: '127.0.0.1' };
    req.cookies = {};

    const chunks: Buffer[] = [];
    const headers: Record<string, any> = {};
    const res: any = new EventEmitter();
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (k: string, v: any) => {
      headers[k.toLowerCase()] = v;
      return res;
    };
    res.getHeader = (k: string) => headers[k.toLowerCase()];
    res.removeHeader = (k: string) => {
      delete headers[k.toLowerCase()];
    };
    res.cookie = () => res;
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

describe('Phase 3: Public Catalog, GSTIN, Trial & Anti-Abuse', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates Indian 15-character GSTIN format and allows empty optional GSTIN', () => {
    expect(isValidGstin('')).toBe(true);
    expect(isValidGstin('29ABCDE1234F1Z5')).toBe(true);
    expect(isValidGstin('INVALID123')).toBe(false);
    expect(isValidGstin('29ABCDE1234F1Z')).toBe(false);
  });

  it('computes active trial days and switches to read-only after expiry', () => {
    const now = new Date('2026-11-30T00:00:00Z');
    const in10Days = new Date('2026-12-10T00:00:00Z');
    const active = computeTrialState('TRIALING', in10Days, now);
    expect(active.daysLeft).toBe(10);
    expect(active.isTrialExpired).toBe(false);
    expect(active.isReadOnly).toBe(false);

    const yesterday = new Date('2026-11-29T00:00:00Z');
    const expired = computeTrialState('TRIALING', yesterday, now);
    expect(expired.daysLeft).toBe(0);
    expect(expired.isTrialExpired).toBe(true);
    expect(expired.isReadOnly).toBe(true);

    const explicitExpired = computeTrialState('EXPIRED', in10Days, now);
    expect(explicitExpired.isReadOnly).toBe(true);
  });

  it('rejects duplicate trial signup by mobile/GSTIN with 409', async () => {
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValueOnce(null);
    vi.spyOn(prisma.tenant, 'findFirst').mockResolvedValueOnce({
      id: 'existing-tenant',
      mobile: '9876543210',
    } as any);

    const app = createApp();
    const res = await invokeApp(app, 'POST', '/api/public/signup', {
      fullName: 'Test Owner',
      email: 'newowner@shop.in',
      mobile: '9876543210',
      password: 'Password@123',
      businessName: 'Test Shop',
      ownerName: 'Test Owner',
      gstin: '29ABCDE1234F1Z5',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      categoryCode: 'retail',
      planCode: 'business',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('free trial has already been used');
  });
});
