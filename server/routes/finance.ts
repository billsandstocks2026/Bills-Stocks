import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { sanitizeText } from '../lib/security.js';
import {
  authenticate,
  enforceWritableSubscription,
  requireTenantScope,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

export const financeRouter = Router();

// Active announcements for logged-in tenants
financeRouter.get(
  '/announcements/active',
  authenticate,
  async (_req, res) => {
    const now = new Date();
    const announcements = await prisma.announcement.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gte: now } }],
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    res.json({ announcements });
  }
);

// Expenses (tenant-isolated)
financeRouter.get(
  '/expenses',
  authenticate,
  requireTenantScope,
  async (req: AuthenticatedRequest, res) => {
    const expenses = await req.tenantDb!.expense.findMany({
      orderBy: { expenseDate: 'desc' },
      take: 200,
    });
    const billsAgg = await req.tenantDb!.bill.aggregate({
      _sum: { total: true },
    });
    const totalExpenses = expenses.reduce((acc, e) => acc + Number(e.amount), 0);
    const totalSales = Number(billsAgg._sum.total || 0);

    res.json({
      expenses,
      pnl: {
        totalSales,
        totalExpenses,
        netProfit: Number((totalSales - totalExpenses).toFixed(2)),
      },
    });
  }
);

financeRouter.post(
  '/expenses',
  authenticate,
  requireTenantScope,
  enforceWritableSubscription,
  async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      category: z.string().min(1).max(60),
      title: z.string().min(1).max(150),
      amount: z.number().positive(),
      paymentMode: z.string().default('cash'),
      expenseDate: z.string().optional(),
      notes: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid expense payload' });
      return;
    }

    const expense = await req.tenantDb!.expense.create({
      data: {
        tenantId: req.tenantId!,
        category: sanitizeText(parsed.data.category),
        title: sanitizeText(parsed.data.title),
        amount: parsed.data.amount,
        paymentMode: parsed.data.paymentMode,
        expenseDate: parsed.data.expenseDate ? new Date(parsed.data.expenseDate) : new Date(),
        notes: parsed.data.notes ? sanitizeText(parsed.data.notes) : null,
      },
    });
    res.status(201).json({ expense });
  }
);

// Client Payments & Party Ledger
financeRouter.get(
  '/client-payments',
  authenticate,
  requireTenantScope,
  async (req: AuthenticatedRequest, res) => {
    const clientId = req.query.clientId ? String(req.query.clientId) : undefined;
    const payments = await req.tenantDb!.clientPayment.findMany({
      where: clientId ? { clientId } : undefined,
      orderBy: { paidAt: 'desc' },
      take: 200,
    });
    res.json({ payments });
  }
);

financeRouter.post(
  '/client-payments',
  authenticate,
  requireTenantScope,
  enforceWritableSubscription,
  async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      clientId: z.string().uuid(),
      amount: z.number().positive(),
      paymentMode: z.string().default('cash'),
      referenceNo: z.string().optional(),
      notes: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment payload' });
      return;
    }

    const client = await req.tenantDb!.client.findFirst({
      where: { id: parsed.data.clientId },
    });
    if (!client) {
      res.status(404).json({ error: 'Client not found' });
      return;
    }

    const payment = await req.tenantDb!.clientPayment.create({
      data: {
        tenantId: req.tenantId!,
        clientId: client.id,
        amount: parsed.data.amount,
        paymentMode: parsed.data.paymentMode,
        referenceNo: parsed.data.referenceNo ? sanitizeText(parsed.data.referenceNo) : null,
        notes: parsed.data.notes ? sanitizeText(parsed.data.notes) : null,
      },
    });

    const nextBalance = Math.max(0, Number(client.outstandingBalance) - parsed.data.amount);
    await req.tenantDb!.client.update({
      where: { id: client.id },
      data: { outstandingBalance: nextBalance },
    });

    res.status(201).json({ payment, outstandingBalance: nextBalance });
  }
);

// Tenant Support Tickets
financeRouter.get(
  '/support/tickets',
  authenticate,
  requireTenantScope,
  async (req: AuthenticatedRequest, res) => {
    const tickets = await req.tenantDb!.supportTicket.findMany({
      include: { messages: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ tickets });
  }
);

financeRouter.post(
  '/support/tickets',
  authenticate,
  requireTenantScope,
  async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      subject: z.string().min(3).max(200),
      category: z.string().default('general'),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
      message: z.string().min(5).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid support ticket payload' });
      return;
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNo: `TKT-${String(Date.now()).slice(-6)}`,
        tenantId: req.tenantId!,
        createdBy: req.auth!.sub,
        subject: sanitizeText(parsed.data.subject),
        category: parsed.data.category,
        priority: parsed.data.priority,
        messages: {
          create: {
            senderId: req.auth!.sub,
            senderType: 'TENANT',
            message: sanitizeText(parsed.data.message),
          },
        },
      },
      include: { messages: true },
    });

    res.status(201).json({ ticket });
  }
);
