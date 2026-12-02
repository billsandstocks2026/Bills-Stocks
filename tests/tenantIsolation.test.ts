import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from 'node:events';
import * as prismaModule from '../server/lib/prisma';
import { applyTenantScopeToArgs, createTenantScopedDb, prisma } from '../server/lib/prisma';
import { signAccessToken } from '../server/lib/security';
import { buildDefaultPermissions, hasModulePermission } from '../server/lib/permissions';
import { createApp } from '../server/app';

/**
 * In-process Express request runner (no TCP port binding required).
 */
async function invokeApp(
  app: ReturnType<typeof createApp>,
  method: string,
  url: string,
  options: { headers?: Record<string, string>; body?: any } = {}
): Promise<{ status: number; body: any }> {
  return new Promise((resolve) => {
    const req: any = new EventEmitter();
    req.method = method.toUpperCase();
    req.url = url;
    req.originalUrl = url;
    req.headers = Object.fromEntries(
      Object.entries(options.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
    );
    req.body = options.body;
    req.ip = '127.0.0.1';
    req.socket = { remoteAddress: '127.0.0.1' };
    req.cookies = {};

    // Skip express.json stream reading by setting _body = true when body is provided
    if (options.body !== undefined) {
      req._body = true;
    }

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
      let parsed: any = raw;
      try {
        parsed = raw ? JSON.parse(raw) : {};
      } catch {
        // leave as string
      }
      resolve({ status: res.statusCode, body: parsed });
      return res;
    };
    res.status = (code: number) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data: any) => {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify(data));
    };
    res.send = (data: any) => res.end(data);

    (app as any).handle(req, res);
  });
}

describe('Multi-Tenant Isolation & RBAC', () => {
  const TENANT_A = '11111111-1111-1111-1111-111111111111';
  const TENANT_B = '22222222-2222-2222-2222-222222222222';
  const OWNER_A_ID = 'aaaa1111-1111-1111-1111-111111111111';
  const CASHIER_A_ID = 'aaaa2222-2222-2222-2222-222222222222';
  const OWNER_B_ID = 'bbbb1111-1111-1111-1111-111111111111';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('createTenantScopedDb query layer', () => {
    it('throws when tenantId is empty', () => {
      expect(() => createTenantScopedDb(prisma, '')).toThrow(
        'Tenant ID is required for tenant-scoped database access'
      );
    });

    it('creates a scoped Prisma extension for a valid tenantId', () => {
      const scoped = createTenantScopedDb(prisma, TENANT_A);
      expect(scoped).toBeDefined();
      expect(typeof scoped.product.findMany).toBe('function');
      expect(typeof scoped.bill.create).toBe('function');
      expect(typeof scoped.client.updateMany).toBe('function');
    });

    it('overrides any spoofed tenantId in reads, writes, and upserts', () => {
      const readArgs = applyTenantScopeToArgs(
        'Product',
        'findMany',
        { where: { tenantId: TENANT_B, isActive: true } },
        TENANT_A
      );
      expect(readArgs.where.tenantId).toBe(TENANT_A);
      expect(readArgs.where.isActive).toBe(true);

      const createArgs = applyTenantScopeToArgs(
        'Bill',
        'create',
        { data: { tenantId: TENANT_B, billNo: 'B-001', total: 500 } },
        TENANT_A
      );
      expect(createArgs.data.tenantId).toBe(TENANT_A);

      const upsertArgs = applyTenantScopeToArgs(
        'Client',
        'upsert',
        {
          where: { id: 'c1', tenantId: TENANT_B },
          create: { name: 'X', tenantId: TENANT_B },
          update: { name: 'Y', tenantId: TENANT_B },
        },
        TENANT_A
      );
      expect(upsertArgs.where.tenantId).toBe(TENANT_A);
      expect(upsertArgs.create.tenantId).toBe(TENANT_A);
      expect(upsertArgs.update.tenantId).toBe(TENANT_A);
    });
  });

  describe('Role-based permission matrix', () => {
    it('grants OWNER full access to all modules', () => {
      expect(hasModulePermission(undefined, 'OWNER', 'products', 'delete')).toBe(true);
      expect(hasModulePermission(undefined, 'OWNER', 'users', 'edit')).toBe(true);
      expect(hasModulePermission(undefined, 'OWNER', 'billing_plan', 'edit')).toBe(true);
    });

    it('restricts CASHIER from creating/deleting products by default', () => {
      expect(hasModulePermission(undefined, 'CASHIER', 'billing', 'create')).toBe(true);
      expect(hasModulePermission(undefined, 'CASHIER', 'products', 'view')).toBe(true);
      expect(hasModulePermission(undefined, 'CASHIER', 'products', 'create')).toBe(false);
      expect(hasModulePermission(undefined, 'CASHIER', 'products', 'delete')).toBe(false);
      expect(hasModulePermission(undefined, 'CASHIER', 'users', 'view')).toBe(false);
    });

    it('applies custom OWNER-configured permissions over defaults', () => {
      const custom = buildDefaultPermissions('CASHIER');
      custom.products.create = true;
      expect(hasModulePermission(custom, 'CASHIER', 'products', 'create')).toBe(true);
    });
  });

  describe('HTTP API tenant isolation & auth guards', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const app = createApp();
      const res = await invokeApp(app, 'GET', '/api/products');
      expect(res.status).toBe(401);
    });

    it('blocks suspended tenants with 403', async () => {
      vi.spyOn(prisma.user, 'findFirst').mockResolvedValueOnce({
        id: OWNER_A_ID,
        isActive: true,
        role: 'OWNER',
        tenantId: TENANT_A,
      } as any);
      vi.spyOn(prisma.tenant, 'findFirst').mockResolvedValueOnce({
        id: TENANT_A,
        status: 'SUSPENDED',
      } as any);

      const token = signAccessToken({
        sub: OWNER_A_ID,
        email: 'owner@a.com',
        role: 'OWNER',
        tenantId: TENANT_A,
      });

      const app = createApp();
      const res = await invokeApp(app, 'GET', '/api/products', {
        headers: { Authorization: `Bearer ${token}` },
      });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('suspended');
    });

    it('prevents Tenant B from reading Tenant A product by ID', async () => {
      const dbProducts = [
        { id: 'prod-a-1', tenantId: TENANT_A, code: 'A001', name: 'Tenant A Secret Item', price: 100 },
      ];

      vi.spyOn(prisma.user, 'findFirst').mockResolvedValue({
        id: OWNER_B_ID,
        isActive: true,
        role: 'OWNER',
        tenantId: TENANT_B,
      } as any);
      vi.spyOn(prisma.tenant, 'findFirst').mockResolvedValue({
        id: TENANT_B,
        status: 'ACTIVE',
      } as any);
      vi.spyOn(prisma.rolePermission, 'findUnique').mockResolvedValue(null);

      vi.spyOn(prismaModule, 'createTenantScopedDb').mockImplementation((_client, tid) => ({
        product: {
          findFirst: (args: any) => {
            const scoped = applyTenantScopeToArgs('Product', 'findFirst', args, tid);
            const match = dbProducts.find(
              (p) => p.id === scoped.where.id && p.tenantId === scoped.where.tenantId
            );
            return Promise.resolve(match || null);
          },
        },
      }) as any);

      const tokenB = signAccessToken({
        sub: OWNER_B_ID,
        email: 'owner@b.com',
        role: 'OWNER',
        tenantId: TENANT_B,
      });

      const app = createApp();
      const res = await invokeApp(app, 'GET', '/api/products/prod-a-1', {
        headers: { Authorization: `Bearer ${tokenB}` },
      });

      expect(res.status).toBe(404);
    });

    it('blocks CASHIER from creating products or updating role permissions', async () => {
      vi.spyOn(prisma.user, 'findFirst').mockResolvedValue({
        id: CASHIER_A_ID,
        isActive: true,
        role: 'CASHIER',
        tenantId: TENANT_A,
      } as any);
      vi.spyOn(prisma.tenant, 'findFirst').mockResolvedValue({
        id: TENANT_A,
        status: 'ACTIVE',
      } as any);
      vi.spyOn(prisma.tenant, 'findUnique').mockResolvedValue({
        id: TENANT_A,
        category: { code: 'retail', modules: [] },
        tenantModules: [],
        subscriptions: [{ plan: { code: 'business', features: [] } }],
      } as any);
      vi.spyOn(prisma.rolePermission, 'findUnique').mockResolvedValue(null);

      const cashierToken = signAccessToken({
        sub: CASHIER_A_ID,
        email: 'cashier@a.com',
        role: 'CASHIER',
        tenantId: TENANT_A,
      });

      const app = createApp();

      const prodRes = await invokeApp(app, 'POST', '/api/products', {
        headers: { Authorization: `Bearer ${cashierToken}` },
        body: { code: 'P1', name: 'Test', price: 10 },
      });
      expect(prodRes.status).toBe(403);

      const permRes = await invokeApp(app, 'PUT', '/api/users/roles/permissions/CASHIER', {
        headers: { Authorization: `Bearer ${cashierToken}` },
        body: { permissions: {} },
      });
      expect(permRes.status).toBe(403);
    });
  });
});
