'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { ActiveYearManagement } from '@/components/settings/active-year-management';
import { getGeneralData } from '../actions';

type GeneralData = {
  projects: { workingYear: string }[];
  activeYearSetting: { value: string } | null;
};

function generateWorkingYears() {
  const currentYear = new Date().getFullYear();
  const years = new Set<string>();
  for (let i = -2; i <= 2; i++) {
    const year = currentYear + i;
    years.add(`${year}/${year + 1}`);
  }
  return Array.from(years).sort((a, b) => a.localeCompare(b));
}

function LoadingSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96" />
      <Skeleton className="h-40 w-full max-w-lg" />
    </div>
  );
}

export default function GeneralSettingsPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<GeneralData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getGeneralData();
      setData(result);
    } catch {
      setData(null);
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

  if (isLoading || authLoading || !data) {
    return <LoadingSkeleton />;
  }

  const existingYears = new Set(data.projects.map((p) => p.workingYear));
  const availableYears = Array.from(
    new Set([...generateWorkingYears(), ...existingYears])
  ).sort((a, b) => a.localeCompare(b));

  const currentActiveYear = data.activeYearSetting?.value || '';

  return (
    <div className="p-6">
      <ActiveYearManagement
        availableYears={availableYears}
        currentActiveYear={currentActiveYear}
        onDataChange={fetchData}
      />
    </div>
  );
}
