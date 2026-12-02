import { Router } from 'express';
import { z } from 'zod';
import {
  authenticate,
  enforceWritableSubscription,
  requireModuleEnabled,
  requirePermission,
  requireTenantScope,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { sanitizeText } from '../lib/security.js';
import { checkPlanLimit } from '../lib/billing.js';

export const tenantDataRouter = Router();

tenantDataRouter.use(authenticate, requireTenantScope, enforceWritableSubscription);

// ── Tenant Workspace Bootstrap (hydrates local IndexedDB on login/signup) ─
tenantDataRouter.get('/tenant/bootstrap', async (req: AuthenticatedRequest, res) => {
  const [companies, categories, brands, products, clients] = await Promise.all([
    req.tenantDb!.company.findMany({ where: { isActive: true }, orderBy: { createdAt: 'asc' } }),
    req.tenantDb!.category.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    req.tenantDb!.brand.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    req.tenantDb!.product.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } }),
    req.tenantDb!.client.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } }),
  ]);

  res.json({ companies, categories, brands, products, clients });
});

// ── Products (tenant-isolated) ─────────────────────────────────────────────
tenantDataRouter.get(
  '/products',
  requireModuleEnabled('products'),
  requirePermission('products', 'view'),
  async (req: AuthenticatedRequest, res) => {
    const products = await req.tenantDb!.product.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ products });
  }
);

const createProductSchema = z.object({
  code: z.string().min(1).max(60),
  name: z.string().min(1).max(200),
  category: z.string().default('General'),
  brand: z.string().default('Standard'),
  unit: z.string().default('pcs'),
  price: z.number().nonnegative(),
  wholesalePrice: z.number().nonnegative().optional(),
  gstRate: z.number().min(0).max(100).optional(),
  hsnCode: z.string().optional(),
  stock: z.number().int().nonnegative().default(0),
  minStock: z.number().int().nonnegative().default(5),
});

tenantDataRouter.post(
  '/products',
  requireModuleEnabled('products'),
  requirePermission('products', 'create'),
  async (req: AuthenticatedRequest, res) => {
    const limitCheck = await checkPlanLimit(req.tenantId!, 'products');
    if (!limitCheck.allowed) {
      res.status(402).json({
        code: 'UPGRADE_REQUIRED',
        error: `Product limit (${limitCheck.limit}) reached on ${limitCheck.planCode} plan. Please upgrade to add more products.`,
      });
      return;
    }

    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid product payload', details: parsed.error.flatten() });
      return;
    }

    const product = await req.tenantDb!.product.create({
      data: {
        tenantId: req.tenantId!,
        code: sanitizeText(parsed.data.code).toUpperCase(),
        name: sanitizeText(parsed.data.name),
        category: sanitizeText(parsed.data.category),
        brand: sanitizeText(parsed.data.brand),
        unit: sanitizeText(parsed.data.unit),
        price: parsed.data.price,
        wholesalePrice: parsed.data.wholesalePrice ?? 0,
        gstRate: parsed.data.gstRate ?? 18,
        hsnCode: parsed.data.hsnCode ? sanitizeText(parsed.data.hsnCode) : null,
        stock: parsed.data.stock,
        minStock: parsed.data.minStock,
      },
    });

    res.status(201).json({ product });
  }
);

tenantDataRouter.get(
  '/products/:id',
  requirePermission('products', 'view'),
  async (req: AuthenticatedRequest, res) => {
    const product = await req.tenantDb!.product.findFirst({
      where: { id: String(req.params.id) },
    });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product });
  }
);

// ── Clients (tenant-isolated) ──────────────────────────────────────────────
tenantDataRouter.get(
  '/clients',
  requirePermission('clients', 'view'),
  async (req: AuthenticatedRequest, res) => {
    const clients = await req.tenantDb!.client.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ clients });
  }
);

// ── Bills (tenant-isolated) ────────────────────────────────────────────────
tenantDataRouter.get(
  '/bills',
  requirePermission('bills', 'view'),
  async (req: AuthenticatedRequest, res) => {
    const bills = await req.tenantDb!.bill.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ bills });
  }
);
