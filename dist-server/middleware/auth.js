import { verifyAccessToken } from '../lib/security.js';
import { prisma, createTenantScopedDb } from '../lib/prisma.js';
import { computeTrialState } from '../lib/catalog.js';
import { resolveTenantModules } from '../lib/modules.js';
import { hasModulePermission, } from '../lib/permissions.js';
/**
 * Verifies Bearer JWT access token and ensures user & tenant are active.
 */
export async function authenticate(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: 'Missing or invalid Authorization header' });
            return;
        }
        const token = authHeader.slice(7).trim();
        const payload = verifyAccessToken(token);
        const user = await prisma.user.findFirst({
            where: { id: payload.sub, deletedAt: null },
            select: { id: true, isActive: true, role: true, tenantId: true },
        });
        if (!user || !user.isActive) {
            res.status(401).json({ error: 'User account is inactive or not found' });
            return;
        }
        req.auth = {
            ...payload,
            role: user.role,
            tenantId: user.tenantId ?? payload.tenantId,
        };
        if (req.auth.tenantId) {
            const tenant = await prisma.tenant.findFirst({
                where: { id: req.auth.tenantId, deletedAt: null },
                select: { id: true, status: true, trialEnd: true },
            });
            if (!tenant) {
                res.status(403).json({ error: 'Tenant not found' });
                return;
            }
            if (tenant.status === 'SUSPENDED') {
                res.status(403).json({ error: 'Tenant account is suspended. Contact support.' });
                return;
            }
            const trialState = computeTrialState(tenant.status, tenant.trialEnd);
            req.tenantId = tenant.id;
            req.tenantStatus = trialState.isTrialExpired ? 'EXPIRED' : tenant.status;
            req.tenantReadOnly = trialState.isReadOnly;
            req.tenantDb = createTenantScopedDb(prisma, tenant.id);
            // Load custom role permissions if configured by tenant OWNER
            const rp = await prisma.rolePermission.findUnique({
                where: {
                    tenantId_role: {
                        tenantId: tenant.id,
                        role: user.role,
                    },
                },
            });
            if (rp?.permissions && typeof rp.permissions === 'object') {
                req.rolePermissions = rp.permissions;
            }
        }
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired access token' });
    }
}
export function requireTenantScope(req, res, next) {
    if (!req.tenantId || !req.tenantDb) {
        res.status(403).json({ error: 'Tenant context is required for this resource' });
        return;
    }
    next();
}
export function requireSuperAdmin(req, res, next) {
    if (req.auth?.role !== 'SUPER_ADMIN') {
        res.status(403).json({ error: 'Super Admin access required' });
        return;
    }
    next();
}
export function requireRole(...allowedRoles) {
    const normalized = allowedRoles.map((r) => r.toUpperCase());
    return (req, res, next) => {
        const userRole = (req.auth?.role || '').toUpperCase();
        if (!normalized.includes(userRole)) {
            res.status(403).json({ error: 'Insufficient role permissions' });
            return;
        }
        next();
    };
}
export function requirePermission(moduleKey, action) {
    return (req, res, next) => {
        const role = req.auth?.role || '';
        if (!hasModulePermission(req.rolePermissions, role, moduleKey, action)) {
            res.status(403).json({
                error: `Permission denied: ${moduleKey}.${action}`,
            });
            return;
        }
        next();
    };
}
/**
 * Blocks mutating operations when a tenant's trial/subscription is EXPIRED (read-only mode).
 * GET/HEAD/OPTIONS remain allowed so businesses can view & export their data.
 */
export function enforceWritableSubscription(req, res, next) {
    const method = req.method.toUpperCase();
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        next();
        return;
    }
    if (req.tenantReadOnly) {
        res.status(402).json({
            code: 'TRIAL_EXPIRED_READ_ONLY',
            error: 'Your trial or subscription has expired. Account is in read-only mode. Please upgrade to continue creating or editing records.',
        });
        return;
    }
    next();
}
/**
 * Blocks API access (403) when a module is disabled for the tenant's category/plan/overrides.
 */
export function requireModuleEnabled(moduleKey) {
    return async (req, res, next) => {
        if (!req.tenantId) {
            res.status(403).json({ error: 'Tenant context required' });
            return;
        }
        const resolved = await resolveTenantModules(req.tenantId);
        if (!resolved.enabledModules[moduleKey]) {
            res.status(403).json({
                code: 'MODULE_DISABLED',
                error: `Module "${moduleKey}" is not enabled for your current category or plan.`,
            });
            return;
        }
        next();
    };
}
