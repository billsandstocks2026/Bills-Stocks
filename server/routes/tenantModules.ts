import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { resolveTenantModules } from '../lib/modules.js';
import {
  authenticate,
  requireRole,
  requireTenantScope,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

export const tenantModulesRouter = Router();

tenantModulesRouter.use(authenticate, requireTenantScope);

tenantModulesRouter.get('/', async (req: AuthenticatedRequest, res) => {
  const resolved = await resolveTenantModules(req.tenantId!);
  res.json({
    ...resolved,
    tenantStatus: req.tenantStatus,
    isReadOnly: Boolean(req.tenantReadOnly),
  });
});

tenantModulesRouter.put(
  '/:moduleKey',
  requireRole('OWNER'),
  async (req: AuthenticatedRequest, res) => {
    const schema = z.object({ enabled: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid toggle payload' });
      return;
    }

    const moduleKey = String(req.params.moduleKey);
    const current = await resolveTenantModules(req.tenantId!);

    if (!current.optionalModules.includes(moduleKey)) {
      res.status(403).json({
        error: `Module "${moduleKey}" is not an optional module for your business category`,
      });
      return;
    }

    await prisma.tenantModule.upsert({
      where: {
        tenantId_moduleKey: {
          tenantId: req.tenantId!,
          moduleKey,
        },
      },
      create: {
        tenantId: req.tenantId!,
        moduleKey,
        enabled: parsed.data.enabled,
        source: 'OWNER_TOGGLE',
        updatedBy: req.auth!.sub,
      },
      update: {
        enabled: parsed.data.enabled,
        source: 'OWNER_TOGGLE',
        updatedBy: req.auth!.sub,
      },
    });

    const updated = await resolveTenantModules(req.tenantId!);
    res.json(updated);
  }
);
