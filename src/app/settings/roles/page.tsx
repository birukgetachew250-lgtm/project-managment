'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { RoleManagement } from '@/components/settings/role-management';
import { getRoleData } from '../actions';
import type { Role } from '@prisma/client';

function LoadingSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function RolesSettingsPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const router = useRouter();
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getRoleData();
      setRoles(result.roles);
    } catch {
      setRoles(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!hasPermission('config:manage-roles')) {
        router.replace('/dashboard');
      } else {
        fetchData();
      }
    }
  }, [authLoading, hasPermission, router, fetchData]);

  if (isLoading || authLoading || !roles) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="p-6">
      <RoleManagement initialRoles={roles} onDataChange={fetchData} />
    </div>
  );
}
