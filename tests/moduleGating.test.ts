import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { computeEffectiveModules } from '../server/lib/modules';
import { prisma } from '../server/lib/prisma';
import { signAccessToken } from '../server/lib/security';
import { createApp } from '../server/app';

async function invokeApp(
  app: ReturnType<typeof createApp>,
  method: string,
  url: string,
  headers: Record<string, string> = {}
): Promise<{ status: number; body: any }> {
  return new Promise((resolve) => {
    const req: any = new EventEmitter();
    req.method = method.toUpperCase();
    req.url = url;
    req.originalUrl = url;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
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
    res.removeHeader = (k: string) => {
      delete resHeaders[k.toLowerCase()];
    };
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

describe('Phase 4: Category & Plan Module Visibility', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('computes (category ∩ plan) for Service business (no stock/products) vs Wholesale Enterprise', () => {
    const serviceBiz = computeEffectiveModules({
      categoryCode: 'service',
      planCode: 'business',
    });
    expect(serviceBiz.enabledModules.products).toBe(false);
    expect(serviceBiz.enabledModules.stock).toBe(false);
    expect(serviceBiz.enabledModules.quotations).toBe(true);
    expect(serviceBiz.enabledModules.transport).toBe(false);

    const wholesaleStarter = computeEffectiveModules({
      categoryCode: 'wholesale',
      planCode: 'starter',
    });
    // Wholesale wants transport & quotations, but Starter plan blocks them
    expect(wholesaleStarter.enabledModules.quotations).toBe(false);
    expect(wholesaleStarter.enabledModules.transport).toBe(false);

    const wholesaleEnterprise = computeEffectiveModules({
      categoryCode: 'wholesale',
      planCode: 'enterprise',
    });
    expect(wholesaleEnterprise.enabledModules.quotations).toBe(true);
    expect(wholesaleEnterprise.enabledModules.transport).toBe(true);
    expect(wholesaleEnterprise.enabledModules.companies).toBe(true);
  });

  it('applies SUPER_ADMIN_OVERRIDE above category & plan restrictions', () => {
    const overridden = computeEffectiveModules({
      categoryCode: 'retail',
      planCode: 'starter',
      tenantOverrides: [
        { moduleKey: 'quotations', enabled: true, source: 'SUPER_ADMIN_OVERRIDE' },
      ],
    });
    expect(overridden.enabledModules.quotations).toBe(true);
  });

  it('returns pharmacy custom fields (batchNo, expiryDate, drugSchedule, rackLocation)', () => {
    const pharmacy = computeEffectiveModules({
      categoryCode: 'pharmacy',
      planCode: 'business',
    });
    expect(pharmacy.customFields).toContain('batchNo');
    expect(pharmacy.customFields).toContain('expiryDate');
    expect(pharmacy.customFields).toContain('drugSchedule');
    expect(pharmacy.customFields).toContain('rackLocation');
  });

  it('blocks API /api/products with 403 when tenant category is Service (no stock)', async () => {
    const TENANT_ID = '33333333-3333-3333-3333-333333333333';
    const USER_ID = 'cccc1111-1111-1111-1111-111111111111';

    vi.spyOn(prisma.user, 'findFirst').mockResolvedValue({
      id: USER_ID,
      isActive: true,
      role: 'OWNER',
      tenantId: TENANT_ID,
    } as any);
    vi.spyOn(prisma.tenant, 'findFirst').mockResolvedValue({
      id: TENANT_ID,
      status: 'ACTIVE',
      trialEnd: null,
    } as any);
    vi.spyOn(prisma.rolePermission, 'findUnique').mockResolvedValue(null);
    vi.spyOn(prisma.tenant, 'findUnique').mockResolvedValue({
      id: TENANT_ID,
      category: { code: 'service', modules: [] },
      tenantModules: [],
      subscriptions: [{ plan: { code: 'business', features: [] } }],
    } as any);

    const token = signAccessToken({
      sub: USER_ID,
      email: 'owner@service.in',
      role: 'OWNER',
      tenantId: TENANT_ID,
    });

    const app = createApp();
    const res = await invokeApp(app, 'GET', '/api/products', {
      Authorization: `Bearer ${token}`,
    });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('MODULE_DISABLED');
  });
});
