import { getDelegations, getUsers, getProjects } from './actions';
import { DelegationClient } from './delegation-client';
import { auth } from '@/auth';
import prisma from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function DelegationApprovalsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { roles: true },
  });

  const isAdmin = dbUser?.roles.some(r => r.name === 'Admin' || r.permissions.includes('delegation:approve')) ?? false;

  const [delegations, users, projects] = await Promise.all([
    getDelegations(session.user.id, isAdmin),
    getUsers(),
    getProjects(),
  ]);

  return (
    <DelegationClient
      delegations={delegations}
      users={users}
      projects={projects}
      currentUserId={session.user.id}
      isAdmin={isAdmin}
    />
  );
}
