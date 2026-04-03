'use server';

import prisma from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { logAudit } from '@/lib/audit';

export async function getDelegations(userId: string, isAdmin: boolean) {
  const where = isAdmin ? {} : {
    OR: [
      { delegatorId: userId },
      { delegateeId: userId },
      { reviewedById: userId },
    ],
  };

  const delegations = await prisma.roleDelegation.findMany({
    where,
    include: {
      delegator: { select: { id: true, name: true, email: true, avatar: true } },
      delegatee: { select: { id: true, name: true, email: true, avatar: true } },
      reviewedBy: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return JSON.parse(JSON.stringify(delegations));
}

export async function createDelegation(formData: {
  delegatedRole: string;
  reason: string;
  delegateeId: string;
  projectId?: string;
  startDate?: string;
  endDate?: string;
}) {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Unauthorized' };

  const delegation = await prisma.roleDelegation.create({
    data: {
      delegatedRole: formData.delegatedRole,
      reason: formData.reason,
      delegatorId: session.user.id,
      delegateeId: formData.delegateeId,
      projectId: formData.projectId || null,
      startDate: formData.startDate ? new Date(formData.startDate) : null,
      endDate: formData.endDate ? new Date(formData.endDate) : null,
      status: 'PENDING',
    },
  });

  // Notify admin and the delegatee
  const [admins] = await Promise.all([
    prisma.user.findMany({
      where: { roles: { some: { name: 'Admin' } } },
      select: { id: true },
    }),
  ]);

  const notificationData = admins.map(admin => ({
    message: `Role delegation request from ${session.user?.name}: delegate "${formData.delegatedRole}" role to ${formData.delegateeId}`,
    link: '/delegation-approvals',
    type: 'DELEGATION',
    recipientId: admin.id,
    senderId: session.user!.id!,
  }));

  await prisma.notification.createMany({ data: notificationData });

  await logAudit({
    action: 'CREATE_DELEGATION',
    entity: 'Delegation',
    entityId: delegation.id,
    details: { role: formData.delegatedRole, delegatee: formData.delegateeId },
    userId: session.user.id,
  });

  revalidatePath('/delegation-approvals');
  return { success: true, delegation: JSON.parse(JSON.stringify(delegation)) };
}

export async function reviewDelegation(delegationId: string, status: 'APPROVED' | 'REJECTED', reviewNotes: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Unauthorized' };

  const delegation = await prisma.roleDelegation.update({
    where: { id: delegationId },
    data: { status, reviewNotes, reviewedById: session.user.id },
    include: {
      delegator: { select: { id: true, name: true } },
      delegatee: { select: { id: true, name: true } },
    },
  });

  // Notify delegator
  await prisma.notification.create({
    data: {
      message: `Your delegation request for "${delegation.delegatedRole}" role was ${status.toLowerCase()}.${reviewNotes ? ` Notes: ${reviewNotes}` : ''}`,
      link: '/delegation-approvals',
      type: status === 'APPROVED' ? 'APPROVAL' : 'WARNING',
      recipientId: delegation.delegatorId,
      senderId: session.user.id,
    },
  });

  // If approved, also notify the delegatee
  if (status === 'APPROVED') {
    await prisma.notification.create({
      data: {
        message: `You have been delegated the "${delegation.delegatedRole}" role by ${delegation.delegator.name}.`,
        link: '/delegation-approvals',
        type: 'DELEGATION',
        recipientId: delegation.delegateeId,
        senderId: session.user.id,
      },
    });
  }

  await logAudit({
    action: status === 'APPROVED' ? 'APPROVE_DELEGATION' : 'REJECT_DELEGATION',
    entity: 'Delegation',
    entityId: delegationId,
    details: { status, reviewNotes },
    userId: session.user.id,
  });

  revalidatePath('/delegation-approvals');
  return { success: true };
}

export async function getUsers() {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, avatar: true, roles: { select: { name: true } } },
    orderBy: { name: 'asc' },
  });
  return JSON.parse(JSON.stringify(users));
}

export async function getProjects() {
  const projects = await prisma.project.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
  return JSON.parse(JSON.stringify(projects));
}
