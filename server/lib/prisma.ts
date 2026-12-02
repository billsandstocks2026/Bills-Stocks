import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function buildPoolSafeDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  let url = raw.trim();
  // On Vercel serverless, Supabase session pooler (:5432) quickly hits MaxClientsInSessionMode;
  // automatically upgrade pooler.supabase.com:5432 to transaction pooler (:6543) with pgbouncer=true.
  if (process.env.VERCEL && url.includes('pooler.supabase.com:5432/')) {
    url = url.replace('pooler.supabase.com:5432/', 'pooler.supabase.com:6543/');
  }
  if (url.includes('pooler.supabase.com') && !url.includes('connection_limit=')) {
    const limit = url.includes(':6543/') ? (process.env.VERCEL ? '5' : '10') : (process.env.VERCEL ? '1' : '3');
    url += (url.includes('?') ? '&' : '?') + `connection_limit=${limit}`;
  }
  if (url.includes(':6543/') && !url.includes('pgbouncer=')) {
    url += (url.includes('?') ? '&' : '?') + 'pgbouncer=true';
  }
  if (url.includes('supabase.com') && !url.includes('schema=')) {
    url += (url.includes('?') ? '&' : '?') + 'schema=saas';
  }
  if (!url.includes('connect_timeout=')) {
    url += (url.includes('?') ? '&' : '?') + 'connect_timeout=10';
  }
  return url;
}

const poolSafeUrl = buildPoolSafeDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    ...(poolSafeUrl ? { datasources: { db: { url: poolSafeUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

globalForPrisma.prisma = prisma;

/**
 * Single tenant-isolation query layer.
 * Every tenant-scoped model read/write MUST go through this wrapper so a tenant
 * can never read, update, or delete another tenant's records.
 */
export const TENANT_SCOPED_MODELS = new Set([
  'company',
  'brand',
  'category',
  'product',
  'client',
  'bill',
  'billItem',
  'stockMovement',
  'purchaseOrder',
  'saleOrder',
  'quotation',
  'invoice',
  'transportEntry',
  'clientPayment',
  'expense',
  'activityLog',
  'rolePermission',
  'tenantModule',
  'supportTicket',
]);

export function applyTenantScopeToArgs(
  model: string,
  operation: string,
  args: Record<string, any> | undefined,
  tenantId: string
): Record<string, any> {
  if (!tenantId) {
    throw new Error('Tenant ID is required for tenant-scoped database access');
  }

  const modelKey = model.charAt(0).toLowerCase() + model.slice(1);
  if (!TENANT_SCOPED_MODELS.has(modelKey)) {
    return args || {};
  }

  const mutableArgs = { ...(args || {}) };

  if (
    operation === 'findMany' ||
    operation === 'findFirst' ||
    operation === 'findFirstOrThrow' ||
    operation === 'count' ||
    operation === 'aggregate' ||
    operation === 'groupBy' ||
    operation === 'updateMany' ||
    operation === 'deleteMany' ||
    operation === 'findUnique' ||
    operation === 'findUniqueOrThrow' ||
    operation === 'update' ||
    operation === 'delete'
  ) {
    mutableArgs.where = { ...(mutableArgs.where || {}), tenantId };
  } else if (operation === 'create') {
    mutableArgs.data = { ...(mutableArgs.data || {}), tenantId };
  } else if (operation === 'createMany') {
    if (Array.isArray(mutableArgs.data)) {
      mutableArgs.data = mutableArgs.data.map((row: Record<string, any>) => ({
        ...row,
        tenantId,
      }));
    } else if (mutableArgs.data) {
      mutableArgs.data = { ...mutableArgs.data, tenantId };
    }
  } else if (operation === 'upsert') {
    mutableArgs.where = { ...(mutableArgs.where || {}), tenantId };
    mutableArgs.create = { ...(mutableArgs.create || {}), tenantId };
    mutableArgs.update = { ...(mutableArgs.update || {}), tenantId };
  }

  return mutableArgs;
}

export function createTenantScopedDb(client: PrismaClient, tenantId: string) {
  if (!tenantId) {
    throw new Error('Tenant ID is required for tenant-scoped database access');
  }

  return client.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const scopedArgs = applyTenantScopeToArgs(
            model,
            operation,
            args as Record<string, any>,
            tenantId
          );
          return query(scopedArgs);
        },
      },
    },
  });
}

export type TenantScopedPrisma = ReturnType<typeof createTenantScopedDb>;
