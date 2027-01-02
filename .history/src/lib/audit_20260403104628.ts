'use server';

import prisma from '@/lib/db';

export type AuditAction =
  | 'USER_LOGIN' | 'USER_LOGOUT' | 'USER_REGISTER'
  | 'CREATE_PROJECT' | 'UPDATE_PROJECT' | 'DELETE_PROJECT'
  | 'CREATE_MILESTONE' | 'UPDATE_MILESTONE' | 'DELETE_MILESTONE'
  | 'CREATE_TASK' | 'UPDATE_TASK' | 'DELETE_TASK' | 'ASSIGN_TASK'
  | 'APPROVE_TASK' | 'REJECT_TASK'
  | 'APPROVE_PAYMENT' | 'REJECT_PAYMENT' | 'CREATE_PAYMENT'
  | 'APPROVE_TIMELINE' | 'REJECT_TIMELINE' | 'REQUEST_TIMELINE'
  | 'APPROVE_DELEGATION' | 'REJECT_DELEGATION' | 'CREATE_DELEGATION'
  | 'UPLOAD_ATTACHMENT' | 'DELETE_ATTACHMENT'
  | 'UPDATE_SETTINGS' | 'CREATE_USER' | 'UPDATE_USER' | 'DELETE_USER'
  | 'RESOLVE_BLOCKER' | 'CREATE_BLOCKER';

export async function logAudit({
  action,
  entity,
  entityId,
  details,
  userId,
  ipAddress,
  userAgent,
}: {
  action: AuditAction;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
  userId: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: { action, entity, entityId, details, userId, ipAddress, userAgent },
    });
  } catch {
    // Audit logging should never break the main flow
    console.error('[AuditLog] Failed to write audit log:', { action, entity, entityId });
  }
}
