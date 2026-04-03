'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { UserManagement } from '@/components/settings/user-management';
import { getUserData } from '../actions';
import type { Role, User } from '@prisma/client';

type UserWithRoles = User & { roles: Role[] };

function LoadingSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function UsersSettingsPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserWithRoles[] | null>(null);
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getUserData();
      setUsers(result.users);
      setRoles(result.roles);
    } catch {
      setUsers(null);
      setRoles(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!hasPermission('config:manage-users')) {
        router.replace('/dashboard');
      } else {
        fetchData();
      }
    }
  }, [authLoading, hasPermission, router, fetchData]);

  if (isLoading || authLoading || !users || !roles) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="p-6">
      <UserManagement initialUsers={users} initialRoles={roles} onDataChange={fetchData} />
    </div>
  );
}
