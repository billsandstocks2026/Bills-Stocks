import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { BUSINESS_CATEGORIES, PLANS_CATALOG, isValidGstin, } from '../lib/catalog.js';
import { CATEGORY_STARTER_DATA } from '../lib/categoryDefaults.js';
import { generateRandomToken, hashPassword, sanitizeText, sha256, signAccessToken, signRefreshToken, } from '../lib/security.js';
import { env } from '../lib/env.js';
import { sendEmail } from '../lib/email.js';
export const publicRouter = Router();
publicRouter.get('/plans', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const dbPlans = await prisma.plan.findMany({
            where: { isActive: true },
            include: { prices: true, features: true },
            orderBy: { sortOrder: 'asc' },
        });
        if (dbPlans.length > 0) {
            res.json({ plans: dbPlans });
            return;
        }
    }
    catch {
        // Fallback to canonical catalog if DB not yet migrated
    }
    res.json({ plans: PLANS_CATALOG });
});
publicRouter.get('/categories', async (_req, res) => {
    try {
        const dbCategories = await prisma.businessCategory.findMany({
            where: { isActive: true },
            include: { modules: true },
            orderBy: { sortOrder: 'asc' },
        });
        if (dbCategories.length > 0) {
            res.json({ categories: dbCategories });
            return;
        }
    }
    catch {
        // Fallback to canonical catalog
    }
    res.json({ categories: BUSINESS_CATEGORIES });
});
const signupSchema = z.object({
    // Step 1: Account
    fullName: z.string().min(2).max(100),
    email: z.string().email(),
    mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    // Step 2: Business details
    businessName: z.string().min(2).max(150),
    ownerName: z.string().min(2).max(100),
    gstin: z.string().optional().default(''),
    address: z.string().max(300).optional().default(''),
    city: z.string().min(2).max(80),
    state: z.string().min(2).max(80),
    stateCode: z.string().max(10).optional().default('29'),
    pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
    logoUrl: z.string().max(500000).optional().default(''),
    // Step 3: Category
    categoryCode: z.enum([
        'retail',
        'grocery',
        'electrical',
        'pharmacy',
        'textile',
        'wholesale',
        'manufacturing',
        'service',
        'other',
    ]),
    customModules: z.record(z.string(), z.boolean()).optional(),
    // Step 4: Plan selection (defaults to business trial)
    planCode: z.enum(['starter', 'business', 'enterprise']).default('business'),
});
function slugify(input) {
    const base = input
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
    const suffix = Math.random().toString(36).slice(2, 6);
    return `${base || 'shop'}-${suffix}`;
}
publicRouter.post('/signup', async (req, res) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            error: 'Please check your signup details',
            details: parsed.error.flatten(),
        });
        return;
    }
    const data = parsed.data;
    const normalizedEmail = data.email.trim().toLowerCase();
    const normalizedMobile = data.mobile.trim();
    const normalizedGstin = data.gstin.trim().toUpperCase() || null;
    if (!isValidGstin(normalizedGstin)) {
        res.status(400).json({ error: 'Invalid GSTIN format (expected 15-character GSTIN)' });
        return;
    }
    // Anti-trial-abuse check: 1 trial per email, per mobile, per GSTIN
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
        res.status(409).json({
            error: 'An account with this email already exists. Please sign in or reset your password.',
        });
        return;
    }
    const existingTenant = await prisma.tenant.findFirst({
        where: {
            OR: [
                { email: normalizedEmail },
                { mobile: normalizedMobile },
                ...(normalizedGstin ? [{ gstin: normalizedGstin }] : []),
            ],
        },
    });
    if (existingTenant) {
        res.status(409).json({
            error: 'A free trial has already been used for this email, mobile number, or GSTIN. Please login or contact support.',
        });
        return;
    }
    const passwordHash = await hashPassword(data.password);
    const trialStart = new Date();
    const trialEnd = new Date(trialStart.getTime() + 14 * 24 * 60 * 60 * 1000);
    const verifyToken = generateRandomToken(24);
    // Ensure category & plan exist in DB (auto-seed from catalog if missing)
    const catDef = BUSINESS_CATEGORIES.find((c) => c.code === data.categoryCode);
    let dbCategory = await prisma.businessCategory.findUnique({
        where: { code: catDef.code },
    });
    if (!dbCategory) {
        dbCategory = await prisma.businessCategory.create({
            data: {
                code: catDef.code,
                name: catDef.name,
                icon: catDef.icon,
                description: catDef.description,
                customFieldsSchema: catDef.customFields,
            },
        });
    }
    const planDef = PLANS_CATALOG.find((p) => p.code === data.planCode) || PLANS_CATALOG[1];
    let dbPlan = await prisma.plan.findUnique({ where: { code: planDef.code } });
    if (!dbPlan) {
        dbPlan = await prisma.plan.create({
            data: {
                code: planDef.code,
                name: planDef.name,
                description: planDef.description,
                isPopular: planDef.isPopular,
            },
        });
    }
    const result = await prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.create({
            data: {
                name: sanitizeText(data.businessName),
                slug: slugify(data.businessName),
                ownerName: sanitizeText(data.ownerName),
                email: normalizedEmail,
                mobile: normalizedMobile,
                gstin: normalizedGstin,
                address: sanitizeText(data.address),
                city: sanitizeText(data.city),
                state: sanitizeText(data.state),
                stateCode: data.stateCode || '29',
                pincode: data.pincode,
                logoUrl: data.logoUrl || null,
                categoryId: dbCategory.id,
                status: 'TRIALING',
                trialStart,
                trialEnd,
            },
        });
        const [user, company] = await Promise.all([
            tx.user.create({
                data: {
                    tenantId: tenant.id,
                    fullName: sanitizeText(data.fullName),
                    email: normalizedEmail,
                    mobile: normalizedMobile,
                    passwordHash,
                    role: 'OWNER',
                    isActive: true,
                    emailVerifyToken: sha256(verifyToken),
                },
            }),
            tx.company.create({
                data: {
                    tenantId: tenant.id,
                    name: sanitizeText(data.businessName).toUpperCase(),
                    tradeName: sanitizeText(data.businessName),
                    gstin: normalizedGstin,
                    phone: normalizedMobile,
                    email: normalizedEmail,
                    address: sanitizeText(data.address),
                    city: sanitizeText(data.city),
                    state: sanitizeText(data.state),
                    stateCode: data.stateCode || '29',
                    pincode: data.pincode,
                    isDefault: true,
                    isActive: true,
                },
            }),
        ]);
        // Seed category-specific Categories, Brands, Starter Products, Subscription & Modules in parallel
        const starter = CATEGORY_STARTER_DATA[data.categoryCode] || CATEGORY_STARTER_DATA.retail;
        const parallelOps = [];
        if (starter.categories.length > 0) {
            parallelOps.push(tx.category.createMany({
                data: starter.categories.map((catName) => ({
                    tenantId: tenant.id,
                    companyId: company.id,
                    name: catName,
                    isActive: true,
                })),
            }));
        }
        if (starter.brands.length > 0) {
            parallelOps.push(tx.brand.createMany({
                data: starter.brands.map((brandName) => ({
                    tenantId: tenant.id,
                    companyId: company.id,
                    name: brandName,
                    isActive: true,
                })),
            }));
        }
        if (starter.products.length > 0) {
            parallelOps.push(tx.product.createMany({
                data: starter.products.map((prod) => ({
                    tenantId: tenant.id,
                    companyId: company.id,
                    code: prod.code,
                    name: prod.name,
                    category: prod.category,
                    brand: prod.brand,
                    unit: prod.unit,
                    price: prod.price,
                    wholesalePrice: prod.wholesalePrice,
                    gstRate: prod.gstRate,
                    hsnCode: prod.hsnCode ?? null,
                    stock: prod.stock,
                    barcode: prod.barcode ?? null,
                    batchNo: prod.batchNo ?? null,
                    rackLocation: prod.rackLocation ?? null,
                    drugSchedule: prod.drugSchedule ?? null,
                    size: prod.size ?? null,
                    color: prod.color ?? null,
                    designNo: prod.designNo ?? null,
                    modelNo: prod.modelNo ?? null,
                    warrantyMonths: prod.warrantyMonths ?? null,
                    itemType: prod.itemType ?? 'GOODS',
                    isActive: true,
                })),
            }));
        }
        parallelOps.push(tx.subscription.create({
            data: {
                tenantId: tenant.id,
                planId: dbPlan.id,
                billingCycle: 'MONTHLY',
                status: 'TRIALING',
                currentPeriodStart: trialStart,
                currentPeriodEnd: trialEnd,
            },
        }));
        if (data.categoryCode === 'other' && data.customModules) {
            const overrides = Object.entries(data.customModules).map(([moduleKey, enabled]) => ({
                tenantId: tenant.id,
                moduleKey,
                enabled: Boolean(enabled),
                source: 'OWNER_TOGGLE',
                updatedBy: user.id,
            }));
            if (overrides.length > 0) {
                parallelOps.push(tx.tenantModule.createMany({ data: overrides }));
            }
        }
        await Promise.all(parallelOps);
        return { tenant, user };
    }, { maxWait: 10000, timeout: 30000 });
    const rawRefreshToken = signRefreshToken(result.user.id, generateRandomToken(16));
    await prisma.refreshToken.create({
        data: {
            userId: result.user.id,
            tokenHash: sha256(rawRefreshToken),
            expiresAt: new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000),
            ipAddress: req.ip || null,
            userAgent: req.headers['user-agent'] || null,
        },
    });
    const accessToken = signAccessToken({
        sub: result.user.id,
        email: result.user.email,
        role: result.user.role,
        tenantId: result.tenant.id,
    });
    res.cookie('bs_refresh_token', rawRefreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
        path: '/api/auth',
    });
    // Send welcome email (non-blocking)
    sendEmail({
        to: result.user.email,
        subject: 'Welcome to Bills & Stocks — Your 14-Day Free Trial Has Started!',
        html: `<p>Hi ${result.user.fullName},</p><p>Your workspace for <strong>${result.tenant.name}</strong> is ready. Your 14-day free trial runs until ${trialEnd.toDateString()}.</p>`,
    }).catch(() => { });
    res.status(201).json({
        accessToken,
        user: {
            id: result.user.id,
            fullName: result.user.fullName,
            email: result.user.email,
            role: result.user.role,
            tenantId: result.tenant.id,
        },
        tenant: {
            id: result.tenant.id,
            name: result.tenant.name,
            status: result.tenant.status,
            trialStart: result.tenant.trialStart,
            trialEnd: result.tenant.trialEnd,
            categoryCode: data.categoryCode,
            planCode: data.planCode,
        },
    });
});
