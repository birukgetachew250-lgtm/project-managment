'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { cn } from '@/lib/utils';
import { CalendarRange, Tag, Users, ShieldCheck, Settings2 } from 'lucide-react';

const navSections = [
  {
    href: '/settings/general',
    label: 'General',
    icon: CalendarRange,
    permission: 'settings:manage',
    description: 'Active working year',
  },
  {
    href: '/settings/statuses',
    label: 'Project Statuses',
    icon: Tag,
    permission: 'settings:manage',
    description: 'Manage status labels',
  },
  {
    href: '/settings/users',
    label: 'User Management',
    icon: Users,
    permission: 'config:manage-users',
    description: 'Add & edit users',
  },
  {
    href: '/settings/roles',
    label: 'Roles & Permissions',
    icon: ShieldCheck,
    permission: 'config:manage-roles',
    description: 'Role configuration',
  },
] as const;

export function SettingsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { hasPermission } = useAuth();

  const visibleSections = navSections.filter((s) => hasPermission(s.permission));

  return (
    <div className="flex flex-1 min-h-0">
      <aside className="w-56 shrink-0 border-r bg-background flex flex-col py-6 px-3 gap-1">
        <div className="flex items-center gap-2 px-2 mb-4">
          <Settings2 className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold tracking-tight">Settings</span>
        </div>

        {visibleSections.map((s) => {
          const active = pathname.startsWith(s.href);
          return (
            <Link
              key={s.href}
              href={s.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                active
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <s.icon className="h-4 w-4 shrink-0" />
              <span>{s.label}</span>
            </Link>
          );
        })}
      </aside>

      <div className="flex-1 min-w-0 overflow-auto">
        {children}
      </div>
    </div>
  );
}
