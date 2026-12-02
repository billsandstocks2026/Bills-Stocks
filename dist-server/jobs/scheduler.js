import { prisma } from '../lib/prisma.js';
import { sendEmail } from '../lib/email.js';
export async function runDailyTrialAndGraceJob(now = new Date()) {
    const results = {
        expiredTrials: 0,
        expiredGrace: 0,
        remindersSent: 0,
    };
    // 1. Expire trials whose trialEnd <= now -> EXPIRED (read-only) + 30-day retention
    const retentionDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const dueTrials = await prisma.tenant.findMany({
        where: {
            status: 'TRIALING',
            trialEnd: { lte: now },
            deletedAt: null,
        },
    });
    for (const t of dueTrials) {
        await prisma.tenant.update({
            where: { id: t.id },
            data: { status: 'EXPIRED', dataRetentionUntil: retentionDate },
        });
        await prisma.subscription.updateMany({
            where: { tenantId: t.id, status: 'TRIALING' },
            data: { status: 'EXPIRED' },
        });
        await sendEmail({
            to: t.email,
            subject: 'Your Bills & Stocks 14-day trial has expired',
            html: `<p>Hi ${t.ownerName},</p><p>Your workspace <strong>${t.name}</strong> is now in read-only mode. Upgrade anytime within 30 days to resume billing.</p>`,
        }).catch(() => { });
        results.expiredTrials++;
    }
    // 2. Expire 3-day grace periods whose graceEnd <= now -> EXPIRED
    const dueGrace = await prisma.tenant.findMany({
        where: {
            status: 'GRACE',
            graceEnd: { lte: now },
            deletedAt: null,
        },
    });
    for (const t of dueGrace) {
        await prisma.tenant.update({
            where: { id: t.id },
            data: { status: 'EXPIRED', dataRetentionUntil: retentionDate },
        });
        results.expiredGrace++;
    }
    // 3. Send Day 7 & Day 12 trial reminders
    const activeTrials = await prisma.tenant.findMany({
        where: { status: 'TRIALING', trialStart: { not: null }, trialEnd: { gt: now }, deletedAt: null },
    });
    for (const t of activeTrials) {
        if (!t.trialStart)
            continue;
        const daysElapsed = Math.floor((now.getTime() - t.trialStart.getTime()) / (1000 * 60 * 60 * 24));
        if (daysElapsed === 7 || daysElapsed === 12) {
            await sendEmail({
                to: t.email,
                subject: `Bills & Stocks Trial Reminder — Day ${daysElapsed}`,
                html: `<p>Hi ${t.ownerName},</p><p>You have ${14 - daysElapsed} days left in your trial for <strong>${t.name}</strong>.</p>`,
            }).catch(() => { });
            results.remindersSent++;
        }
    }
    return results;
}
export function startScheduler() {
    const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
    const timer = setInterval(() => {
        runDailyTrialAndGraceJob().catch((err) => console.error('Scheduled trial/grace job error:', err));
    }, SIX_HOURS_MS);
    return () => clearInterval(timer);
}
