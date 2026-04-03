'use server';

import prisma from '@/lib/db';

export async function getAuditLogs({ page = 1, limit = 50, search = '', entity = '' } = {}) {
  const skip = (page - 1) * limit;
  const where: any = {};
  if (entity && entity !== 'all') where.entity = entity;
  if (search) {
    where.OR = [
      { action: { contains: search, mode: 'insensitive' } },
      { entity: { contains: search, mode: 'insensitive' } },
      { user: { name: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs: JSON.parse(JSON.stringify(logs)), total, page, limit };
}
