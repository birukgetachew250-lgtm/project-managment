
'use server';

import prisma from '@/lib/db';

/** Returns all Project Managers with their assigned projects */
export async function getPmoOrgStructure() {
  const pms = await prisma.user.findMany({
    where: {
      roles: { some: { name: 'Project Manager' } },
    },
    include: {
      Project: {
        include: {
          status: { select: { name: true } },
        },
        orderBy: { name: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  });

  return JSON.parse(JSON.stringify(pms));
}
