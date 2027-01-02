'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { ProjectStatusManagement } from '@/components/settings/status-management';
import { getStatusData } from '../actions';
import type { ProjectStatus } from '@prisma/client';

function LoadingSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-40 w-full max-w-lg" />
    </div>
  );
}

export default function StatusesSettingsPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const router = useRouter();
  const [statuses, setStatuses] = useState<ProjectStatus[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getStatusData();
      setStatuses(result.projectStatuses);
    } catch {
      setStatuses(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!hasPermission('settings:manage')) {
        router.replace('/dashboard');
      } else {
        fetchData();
      }
    }
  }, [authLoading, hasPermission, router, fetchData]);

  if (isLoading || authLoading || !statuses) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="p-6">
      <ProjectStatusManagement initialStatuses={statuses} onDataChange={fetchData} />
    </div>
  );
}
