import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { computeTrialState } from '../lib/catalog.js';
import { resolveTenantModules } from '../lib/modules.js';
import { authenticate, requireRole, requireTenantScope, } from '../middleware/auth.js';
export const tenantModulesRouter = Router();
tenantModulesRouter.use(authenticate, requireTenantScope);
tenantModulesRouter.get('/', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const resolved = await resolveTenantModules(req.tenantId);
    const tenant = await prisma.tenant.findUnique({
        where: { id: req.tenantId },
        select: { status: true, trialStart: true, trialEnd: true },
    });
    const trialState = tenant
        ? computeTrialState(tenant.status, tenant.trialEnd)
        : { daysLeft: 14, isTrialExpired: false, isReadOnly: Boolean(req.tenantReadOnly) };
    res.json({
        ...resolved,
        tenantStatus: tenant?.status || req.tenantStatus,
        trialStart: tenant?.trialStart || null,
        trialEnd: tenant?.trialEnd || null,
        trialDaysLeft: trialState.daysLeft,
        isTrialExpired: trialState.isTrialExpired,
        isReadOnly: trialState.isReadOnly,
    });
});
tenantModulesRouter.put('/:moduleKey', requireRole('OWNER'), async (req, res) => {
    const schema = z.object({ enabled: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid toggle payload' });
        return;
    }
    const moduleKey = String(req.params.moduleKey);
    const current = await resolveTenantModules(req.tenantId);
    if (!current.optionalModules.includes(moduleKey)) {
        res.status(403).json({
            error: `Module "${moduleKey}" is not an optional module for your business category`,
        });
        return;
    }
    await prisma.tenantModule.upsert({
        where: {
            tenantId_moduleKey: {
                tenantId: req.tenantId,
                moduleKey,
            },
        },
        create: {
            tenantId: req.tenantId,
            moduleKey,
            enabled: parsed.data.enabled,
            source: 'OWNER_TOGGLE',
            updatedBy: req.auth.sub,
        },
        update: {
            enabled: parsed.data.enabled,
            source: 'OWNER_TOGGLE',
            updatedBy: req.auth.sub,
        },
    });
    const updated = await resolveTenantModules(req.tenantId);
    res.json(updated);
});
