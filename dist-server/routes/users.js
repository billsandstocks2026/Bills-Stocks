import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { hashPassword, sanitizeText } from '../lib/security.js';
import { ALL_MODULES, buildDefaultPermissions, } from '../lib/permissions.js';
import { authenticate, requirePermission, requireRole, requireTenantScope, } from '../middleware/auth.js';
export const usersRouter = Router();
usersRouter.use(authenticate, requireTenantScope);
const STAFF_ROLES = ['OWNER', 'MANAGER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT'];
usersRouter.get('/', requirePermission('users', 'view'), async (req, res) => {
    const users = await prisma.user.findMany({
        where: { tenantId: req.tenantId, deletedAt: null },
        select: {
            id: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
            lastLoginAt: true,
            createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
    });
    res.json({ users });
});
const createUserSchema = z.object({
    fullName: z.string().min(2).max(100),
    email: z.string().email(),
    mobile: z.string().min(8).max(15).optional(),
    password: z.string().min(8),
    role: z.enum(['MANAGER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT']),
});
usersRouter.post('/', requirePermission('users', 'create'), async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid user payload', details: parsed.error.flatten() });
        return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        res.status(409).json({ error: 'A user with this email already exists' });
        return;
    }
    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
        data: {
            tenantId: req.tenantId,
            fullName: sanitizeText(parsed.data.fullName),
            email,
            mobile: parsed.data.mobile?.trim() || null,
            passwordHash,
            role: parsed.data.role,
            isActive: true,
            emailVerifiedAt: new Date(),
        },
        select: {
            id: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
            createdAt: true,
        },
    });
    res.status(201).json({ user });
});
const updateUserSchema = z.object({
    fullName: z.string().min(2).max(100).optional(),
    email: z.string().email().optional(),
    mobile: z.string().min(8).max(15).optional(),
    role: z.enum(['MANAGER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT']).optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8).optional(),
});
usersRouter.patch('/:id', requirePermission('users', 'edit'), async (req, res) => {
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid update payload', details: parsed.error.flatten() });
        return;
    }
    const target = await prisma.user.findFirst({
        where: { id: String(req.params.id), tenantId: req.tenantId, deletedAt: null },
    });
    if (!target) {
        res.status(404).json({ error: 'User not found in your organization' });
        return;
    }
    if (target.role === 'OWNER' && parsed.data.isActive === false) {
        res.status(400).json({ error: 'Cannot deactivate tenant owner' });
        return;
    }
    let nextEmail;
    if (parsed.data.email) {
        const cleanEmail = parsed.data.email.trim().toLowerCase();
        if (cleanEmail !== target.email) {
            const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
            if (existingEmail && existingEmail.id !== target.id) {
                res.status(409).json({ error: 'A user with this email already exists' });
                return;
            }
            nextEmail = cleanEmail;
        }
    }
    const passwordHash = parsed.data.password ? await hashPassword(parsed.data.password) : undefined;
    const updated = await prisma.user.update({
        where: { id: target.id },
        data: {
            ...(parsed.data.fullName ? { fullName: sanitizeText(parsed.data.fullName) } : {}),
            ...(nextEmail ? { email: nextEmail } : {}),
            ...(parsed.data.mobile !== undefined ? { mobile: parsed.data.mobile.trim() || null } : {}),
            ...(parsed.data.role && target.role !== 'OWNER' ? { role: parsed.data.role } : {}),
            ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
            ...(passwordHash ? { passwordHash } : {}),
        },
        select: {
            id: true,
            fullName: true,
            email: true,
            mobile: true,
            role: true,
            isActive: true,
        },
    });
    res.json({ user: updated });
});
usersRouter.delete('/:id', requirePermission('users', 'delete'), async (req, res) => {
    const target = await prisma.user.findFirst({
        where: { id: String(req.params.id), tenantId: req.tenantId, deletedAt: null },
    });
    if (!target) {
        res.status(404).json({ error: 'User not found in your organization' });
        return;
    }
    if (target.role === 'OWNER') {
        res.status(400).json({ error: 'Cannot delete tenant owner' });
        return;
    }
    await prisma.user.update({
        where: { id: target.id },
        data: { deletedAt: new Date(), isActive: false },
    });
    res.json({ ok: true });
});
/**
 * Role-based permission matrix (editable by tenant OWNER inside Users module)
 */
usersRouter.get('/roles/permissions', requirePermission('users', 'view'), async (req, res) => {
    const custom = await req.tenantDb.rolePermission.findMany();
    const customMap = new Map(custom.map((c) => [c.role, c.permissions]));
    const matrixByRole = STAFF_ROLES.reduce((acc, role) => {
        acc[role] = customMap.get(role) ?? buildDefaultPermissions(role);
        return acc;
    }, {});
    res.json({ modules: ALL_MODULES, permissions: matrixByRole });
});
const modulePermSchema = z.object({
    view: z.boolean(),
    create: z.boolean(),
    edit: z.boolean(),
    delete: z.boolean(),
    export: z.boolean(),
});
usersRouter.put('/roles/permissions/:role', requireRole('OWNER'), async (req, res) => {
    const roleParam = String(req.params.role).toUpperCase();
    if (!['MANAGER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT'].includes(roleParam)) {
        res.status(400).json({ error: 'Only staff roles (MANAGER, CASHIER, STOCK_KEEPER, ACCOUNTANT) can be customized' });
        return;
    }
    const bodySchema = z.object({
        permissions: z.record(z.string(), modulePermSchema),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid permission matrix', details: parsed.error.flatten() });
        return;
    }
    const defaults = buildDefaultPermissions(roleParam);
    const merged = { ...defaults };
    for (const mod of ALL_MODULES) {
        if (parsed.data.permissions[mod]) {
            merged[mod] = parsed.data.permissions[mod];
        }
    }
    const saved = await req.tenantDb.rolePermission.upsert({
        where: {
            tenantId_role: {
                tenantId: req.tenantId,
                role: roleParam,
            },
        },
        create: {
            tenantId: req.tenantId,
            role: roleParam,
            permissions: merged,
        },
        update: {
            permissions: merged,
        },
    });
    res.json({ role: saved.role, permissions: saved.permissions });
});
