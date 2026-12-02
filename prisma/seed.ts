import { PrismaClient } from '@prisma/client';
import { BUSINESS_CATEGORIES, PLANS_CATALOG } from '../server/lib/catalog.js';
import { hashPassword } from '../server/lib/security.js';

const prisma = new PrismaClient();

const DEMO_TENANT_NAMES = [
  ['Sri Sai Supermart', 'retail', 'Karnataka', '29'],
  ['Annapoorna Groceries', 'grocery', 'Tamil Nadu', '33'],
  ['Lakshmi Electricals', 'electrical', 'Tamil Nadu', '33'],
  ['Apollo Care Pharmacy', 'pharmacy', 'Maharashtra', '27'],
  ['Kanchipuram Silks', 'textile', 'Tamil Nadu', '33'],
  ['Bharath Wholesale Depot', 'wholesale', 'Gujarat', '24'],
  ['Apex Precision Mfg', 'manufacturing', 'Maharashtra', '27'],
  ['QuickFix IT Services', 'service', 'Karnataka', '29'],
  ['Metro Hardware Hub', 'electrical', 'Delhi', '07'],
  ['GreenBasket Mart', 'grocery', 'Kerala', '32'],
  ['MedPlus Wellness', 'pharmacy', 'Telangana', '36'],
  ['Vastra Fashion House', 'textile', 'Rajasthan', '08'],
  ['Deccan Distributors', 'wholesale', 'Telangana', '36'],
  ['Shakti Industries', 'manufacturing', 'Tamil Nadu', '33'],
  ['City General Store', 'retail', 'Uttar Pradesh', '09'],
  ['Urban Dental Clinic', 'service', 'Karnataka', '29'],
  ['Sunrise Lights & Fans', 'electrical', 'West Bengal', '19'],
  ['FreshMart Organics', 'grocery', 'Maharashtra', '27'],
  ['Navrang Textiles', 'textile', 'Gujarat', '24'],
  ['Southern Agro Supply', 'wholesale', 'Andhra Pradesh', '37'],
] as const;

async function main() {
  console.log('Seeding Bills & Stocks Multi-Tenant SaaS...');

  // 1. Super Admin
  const superPw = await hashPassword('SuperAdmin@123');
  await prisma.user.upsert({
    where: { email: 'superadmin@billsandstocks.com' },
    create: {
      fullName: 'Platform Super Admin',
      email: 'superadmin@billsandstocks.com',
      passwordHash: superPw,
      role: 'SUPER_ADMIN',
      isActive: true,
      emailVerifiedAt: new Date(),
    },
    update: {},
  });

  // 2. Plans, Prices & Features
  const planMap = new Map<string, string>();
  for (let idx = 0; idx < PLANS_CATALOG.length; idx++) {
    const p = PLANS_CATALOG[idx];
    const plan = await prisma.plan.upsert({
      where: { code: p.code },
      create: {
        code: p.code,
        name: p.name,
        description: p.description,
        isPopular: p.isPopular,
        sortOrder: idx + 1,
        gstPercent: 18,
      },
      update: { name: p.name, description: p.description, isPopular: p.isPopular },
    });
    planMap.set(p.code, plan.id);

    for (const [cycle, amt] of Object.entries(p.prices)) {
      await prisma.planPrice.upsert({
        where: { planId_billingCycle: { planId: plan.id, billingCycle: cycle as any } },
        create: { planId: plan.id, billingCycle: cycle as any, amountInr: amt },
        update: { amountInr: amt },
      });
    }

    for (const [featKey, featVal] of Object.entries(p.features)) {
      await prisma.planFeature.upsert({
        where: { planId_featureKey: { planId: plan.id, featureKey: featKey } },
        create: { planId: plan.id, featureKey: featKey, featureValue: featVal },
        update: { featureValue: featVal },
      });
    }
  }

  // 3. Business Categories & Category Modules
  const catMap = new Map<string, string>();
  for (let idx = 0; idx < BUSINESS_CATEGORIES.length; idx++) {
    const c = BUSINESS_CATEGORIES[idx];
    const cat = await prisma.businessCategory.upsert({
      where: { code: c.code },
      create: {
        code: c.code,
        name: c.name,
        icon: c.icon,
        description: c.description,
        customFieldsSchema: c.customFields,
        sortOrder: idx + 1,
      },
      update: { name: c.name, description: c.description },
    });
    catMap.set(c.code, cat.id);

    for (const [modKey, accessLevel] of Object.entries(c.modules)) {
      await prisma.categoryModule.upsert({
        where: { categoryId_moduleKey: { categoryId: cat.id, moduleKey: modKey } },
        create: { categoryId: cat.id, moduleKey: modKey, accessLevel },
        update: { accessLevel },
      });
    }
  }

  // 4. Email Templates
  const templates = [
    ['welcome', 'Welcome to Bills & Stocks!', '<p>Hi {{ownerName}}, your 14-day trial is active.</p>'],
    ['trial_day7', '7 Days Left in Your Trial', '<p>Hi {{ownerName}}, explore GST invoicing & reports.</p>'],
    ['trial_day12', 'Only 2 Days Left in Your Trial', '<p>Upgrade now to keep billing without interruption.</p>'],
    ['trial_expired', 'Your Trial Has Expired', '<p>Your workspace is now read-only. Upgrade to resume.</p>'],
    ['payment_success', 'Payment Receipt & GST Invoice', '<p>Thank you for your payment of ₹{{amount}}.</p>'],
    ['payment_failed', 'Payment Failed — Action Needed', '<p>Your renewal failed. You have a 3-day grace period.</p>'],
  ];
  for (const [key, subject, bodyHtml] of templates) {
    await prisma.emailTemplate.upsert({
      where: { key },
      create: { key, subject, bodyHtml, variables: ['ownerName', 'amount'] },
      update: {},
    });
  }

  // 5. 20 Demo Tenants
  const ownerPw = await hashPassword('DemoOwner@123');
  const now = new Date();
  for (let i = 0; i < DEMO_TENANT_NAMES.length; i++) {
    const [name, catCode, state, stateCode] = DEMO_TENANT_NAMES[i];
    const slug = `demo-${catCode}-${i + 1}`;
    const email = `owner${i + 1}@${slug}.in`;
    const status = i % 5 === 0 ? 'EXPIRED' : i % 2 === 0 ? 'ACTIVE' : 'TRIALING';
    const planCode = i % 3 === 0 ? 'enterprise' : i % 2 === 0 ? 'business' : 'starter';

    const existing = await prisma.tenant.findUnique({ where: { slug } });
    if (existing) continue;

    const tenant = await prisma.tenant.create({
      data: {
        name,
        slug,
        ownerName: `Owner ${i + 1}`,
        email,
        mobile: `9876543${String(100 + i).slice(-3)}`,
        city: 'Bengaluru',
        state,
        stateCode,
        pincode: '560001',
        categoryId: catMap.get(catCode),
        status: status as any,
        trialStart: now,
        trialEnd: new Date(now.getTime() + (status === 'EXPIRED' ? -1 : 14) * 24 * 60 * 60 * 1000),
      },
    });

    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        fullName: `Owner ${i + 1}`,
        email,
        passwordHash: ownerPw,
        role: 'OWNER',
        emailVerifiedAt: now,
      },
    });

    await prisma.subscription.create({
      data: {
        tenantId: tenant.id,
        planId: planMap.get(planCode)!,
        billingCycle: 'MONTHLY',
        status: status === 'ACTIVE' ? 'ACTIVE' : status === 'EXPIRED' ? 'EXPIRED' : 'TRIALING',
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log('Seed completed: Super Admin, 3 Plans, 9 Categories, 6 Email Templates, 20 Demo Tenants.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
