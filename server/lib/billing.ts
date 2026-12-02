import { prisma } from './prisma.js';
import { resolveTenantModules } from './modules.js';
import { sendEmail } from './email.js';

export interface GstBreakdown {
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
}

export function calculatePlatformGst(
  taxableAmount: number,
  sellerStateCode = '29',
  buyerStateCode = '29',
  gstPercent = 18
): GstBreakdown {
  const cleanTaxable = Math.max(0, Number(taxableAmount.toFixed(2)));
  const totalTax = Number(((cleanTaxable * gstPercent) / 100).toFixed(2));
  const isIntraState = sellerStateCode === buyerStateCode;

  const cgst = isIntraState ? Number((totalTax / 2).toFixed(2)) : 0;
  const sgst = isIntraState ? Number((totalTax - cgst).toFixed(2)) : 0;
  const igst = isIntraState ? 0 : totalTax;
  const totalAmount = Number((cleanTaxable + cgst + sgst + igst).toFixed(2));

  return { taxableAmount: cleanTaxable, cgst, sgst, igst, totalAmount };
}

export function applyCouponDiscount(
  baseAmount: number,
  coupon: {
    discountType: 'PERCENT' | 'FIXED';
    discountValue: number;
    maxDiscount?: number | null;
  } | null
): number {
  if (!coupon) return 0;
  let discount = 0;
  if (coupon.discountType === 'PERCENT') {
    discount = (baseAmount * coupon.discountValue) / 100;
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = coupon.discountValue;
  }
  return Math.min(baseAmount, Math.max(0, Number(discount.toFixed(2))));
}

export async function checkPlanLimit(
  tenantId: string,
  resource: 'products' | 'users' | 'companies' | 'bills_per_month'
): Promise<{ allowed: boolean; current: number; limit: number; planCode: string }> {
  const resolved = await resolveTenantModules(tenantId);
  const featMap = resolved.planFeatures;

  let limit = -1;
  let current = 0;

  if (resource === 'products') {
    limit = Number(featMap.max_products ?? -1);
    current = await prisma.product.count({ where: { tenantId, isActive: true } });
  } else if (resource === 'users') {
    limit = Number(featMap.max_users ?? -1);
    current = await prisma.user.count({ where: { tenantId, deletedAt: null, isActive: true } });
  } else if (resource === 'companies') {
    limit = Number(featMap.max_companies ?? -1);
    current = await prisma.company.count({ where: { tenantId, isActive: true } });
  } else if (resource === 'bills_per_month') {
    limit = Number(featMap.max_bills_per_month ?? -1);
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    current = await prisma.bill.count({
      where: { tenantId, createdAt: { gte: startOfMonth } },
    });
  }

  const allowed = limit === -1 || current < limit;
  return { allowed, current, limit, planCode: resolved.planCode };
}

export async function generatePlatformInvoiceForPayment(paymentId: string) {
  const existing = await prisma.platformInvoice.findUnique({ where: { paymentId } });
  if (existing) return existing;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { tenant: true },
  });
  if (!payment) throw new Error('Payment not found');

  const taxable = Number(payment.amountSubtotal) - Number(payment.discountAmount);
  const gst = calculatePlatformGst(taxable, '29', payment.tenant.stateCode || '29', 18);
  const invoiceNo = `BS-INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

  const invoice = await prisma.platformInvoice.create({
    data: {
      invoiceNo,
      tenantId: payment.tenantId,
      paymentId: payment.id,
      sellerGstin: process.env.PLATFORM_GSTIN || '29AABCB1234F1Z5',
      buyerGstin: payment.tenant.gstin,
      sellerStateCode: '29',
      buyerStateCode: payment.tenant.stateCode || '29',
      taxableAmount: gst.taxableAmount,
      cgst: gst.cgst,
      sgst: gst.sgst,
      igst: gst.igst,
      totalAmount: gst.totalAmount,
    },
  });

  sendEmail({
    to: payment.tenant.email,
    subject: `Payment Receipt & GST Invoice ${invoice.invoiceNo}`,
    html: `<p>Thank you for your payment of ₹${gst.totalAmount} (incl. 18% GST).</p><p>Invoice No: <strong>${invoice.invoiceNo}</strong></p>`,
  }).catch(() => {});

  return invoice;
}
