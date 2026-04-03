
"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FolderKanban,
  GanttChartSquare,
  Home,
  PanelLeft,
  Settings,
  UsersRound,
  Milestone,
  ClipboardCheck,
  ClipboardList,
  AreaChart,
  User,
  Library,
  DollarSign,
  CheckSquare,
  ListTodo,
  Archive,
  Clock,
  ThumbsUp,
  CalendarDays,
  ShieldCheck,
  UserCheck,
  ChevronDown,
  FileText,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ZemenLogo } from "./logo";
import { NotificationBell } from "./notifications/notification-bell";

type MenuItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  permission?: string | string[];
};

type MenuGroup = {
  id: string;
  label: string;
  items: MenuItem[];
};

const menuGroups: MenuGroup[] = [
  {
    id: "personal",
    label: "Personal",
    items: [
      { href: "/dashboard",         label: "Dashboard",   icon: Home,           permission: 'dashboard:view' },
      { href: "/today",             label: "Today",       icon: ListTodo,       permission: 'dashboard:view' },
      { href: "/weekly-activities", label: "Weekly",      icon: CalendarDays,   permission: 'dashboard:view' },
      { href: "/my-tasks",          label: "My Tasks",    icon: ClipboardCheck, permission: 'my-tasks:view' },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { href: "/projects",    label: "Projects",    icon: FolderKanban,     permission: 'projects:read' },
      { href: "/milestones",  label: "Milestones",  icon: Milestone,        permission: 'milestones:view' },
      { href: "/archive",     label: "Archive",     icon: Archive,          permission: 'projects:read' },
      { href: "/gantt",       label: "Gantt",       icon: GanttChartSquare, permission: 'gantt:view' },
    ],
  },
  {
    id: "management",
    label: "Management",
    items: [
      { href: "/team-view",        label: "Team View",       icon: ClipboardList, permission: 'team-view:view' },
      { href: "/task-approvals",   label: "Task Approvals",  icon: ThumbsUp,      permission: 'tasks:approve' },
      { href: "/teams",            label: "Teams",           icon: UsersRound,    permission: 'teams:read' },
      { href: "/pmo-divisions",    label: "PMO Structure",   icon: Library,       permission: 'pmo-divisions:view' },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    items: [
      { href: "/payments",           label: "Payments",           icon: DollarSign,  permission: 'payments:view' },
      { href: "/payment-approvals",  label: "Payment Approvals",  icon: CheckSquare, permission: 'payment-approvals:view' },
      { href: "/timeline-approvals", label: "Timeline Approvals", icon: Clock,       permission: 'timeline:approve' },
    ],
  },
  {
    id: "reports",
    label: "Reports & Admin",
    items: [
      { href: "/ceo-report",            label: "Reports",         icon: AreaChart,  permission: 'reports:view' },
      { href: "/reports",               label: "Export Reports",  icon: FileText,   permission: 'reports:export' },
      { href: "/delegation-approvals",  label: "Delegations",     icon: UserCheck,  permission: 'delegation:manage' },
      { href: "/audit-logs",            label: "Audit Logs",      icon: ShieldCheck,permission: 'audit:view' },
      { href: "/settings",              label: "Settings",        icon: Settings,   permission: ['settings:manage', 'config:manage-users', 'config:manage-roles'] },
    ],
  },
];

function AppSidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const { isOpen, isMobile } = useSidebar();
  const { localUser, logout, hasPermission } = useAuth();
  const router = useRouter();

  // All groups open by default
  const [openGroups, setOpenGroups] = React.useState<Set<string>>(
    () => new Set(menuGroups.map((g) => g.id))
  );

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const userInitials = localUser
    ? `${localUser.firstName?.[0] ?? ""}${localUser.lastName?.[0] ?? ""}`.toUpperCase()
    : "...";
  const userName = localUser?.name ?? "Loading...";
  const userEmail = localUser?.email ?? "...";
  const userRole = localUser?.roles?.[0]?.name ?? "";

  const visibleGroups = menuGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (!item.permission) return true;
      return hasPermission(item.permission);
    }),
  })).filter((group) => group.items.length > 0);

  const isItemActive = (href: string) =>
    pathname.startsWith(href) && (href !== "/dashboard" || pathname === "/dashboard");

  return (
    <Sidebar className={cn(className, "sidebar")}>
      {/* Logo Header */}
      <SidebarHeader>
        <div className="flex items-center gap-2.5">
          <ZemenLogo className="w-8 h-8 shrink-0" />
          {(isOpen || isMobile) && (
            <div className="flex flex-col">
              <h1 className="text-sm font-bold text-foreground leading-tight">Zemen Bank</h1>
              <span className="text-xs text-muted-foreground leading-tight">PMO Portal</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      {/* Navigation */}
      <SidebarContent>
        <nav className={cn("py-3 space-y-1", isOpen || isMobile ? "px-3" : "px-2")}>
          {visibleGroups.map((group) => {
            const isGroupOpen = openGroups.has(group.id);

            if (!isOpen && !isMobile) {
              // Collapsed: just show icons, no group headers
              return (
                <div key={group.id} className="space-y-0.5 mb-2">
                  {group.items.map((item) => {
                    const active = isItemActive(item.href);
                    return (
                      <Link key={item.href} href={item.href}>
                        <Button
                          variant="ghost"
                          className={cn(
                            "h-10 w-10 justify-center p-0 text-foreground/60 hover:text-foreground hover:bg-primary/5",
                            active && "bg-primary/10 text-primary"
                          )}
                          title={item.label}
                        >
                          <item.icon className="h-5 w-5 shrink-0" />
                        </Button>
                      </Link>
                    );
                  })}
                  <div className="h-px bg-border/50 my-1" />
                </div>
              );
            }

            // Expanded: collapsible groups
            return (
              <div key={group.id} className="mb-1">
                {/* Group Header */}
                <button
                  onClick={() => toggleGroup(group.id)}
                  className="flex items-center justify-between w-full px-2 py-1.5 mb-0.5 rounded-md text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-200",
                      !isGroupOpen && "-rotate-90"
                    )}
                  />
                </button>

                {/* Group Items */}
                {isGroupOpen && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = isItemActive(item.href);
                      return (
                        <Link key={item.href} href={item.href}>
                          <Button
                            variant="ghost"
                            data-active={active}
                            className={cn(
                              "h-9 w-full justify-start gap-3 text-foreground/70 hover:text-foreground hover:bg-primary/5 transition-all duration-150 pl-3",
                              active && "bg-primary/10 text-primary font-semibold border-l-2 border-primary pl-[calc(0.75rem-2px)] rounded-l-none"
                            )}
                          >
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="truncate text-sm">{item.label}</span>
                          </Button>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </SidebarContent>

      {/* Footer - User Profile */}
      <SidebarFooter>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className={cn(
                "justify-start w-full gap-2.5 px-2 text-foreground/70 hover:text-foreground hover:bg-primary/5",
                !isOpen && !isMobile && "h-10 w-10 justify-center p-0"
              )}
            >
              <Avatar className="w-8 h-8 shrink-0">
                <AvatarImage src={localUser?.avatar} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              {(isOpen || isMobile) && (
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-sm font-semibold leading-tight text-foreground truncate">{userName}</span>
                  <span className="text-xs text-muted-foreground leading-tight truncate">{userRole}</span>
                </div>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{userName}</p>
                <p className="text-xs leading-none text-muted-foreground">{userEmail}</p>
                {userRole && <p className="text-xs text-primary font-medium">{userRole}</p>}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/profile")}>
              <User className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isMobile, toggleSidebar, isOpen } = useSidebar();
  const { localUser, logout } = useAuth();
  const router = useRouter();

  const userInitials = localUser
    ? `${localUser.firstName?.[0] ?? ''}${localUser.lastName?.[0] ?? ''}`.toUpperCase()
    : '?';
  const userName = localUser?.name ?? '';
  const userRole = localUser?.roles?.[0]?.name ?? '';

  return (
    <div
      className={cn(
        "min-h-screen w-full",
      )}
    >
      <AppSidebar />
      <main className={cn(
        "flex flex-col flex-1",
        !isMobile && (isOpen ? "pl-[280px]" : "pl-[56px]"),
        "transition-all duration-300 ease-in-out"
      )}>
        <header
          className={cn(
            "sticky top-0 z-10 flex items-center h-16 gap-4 px-4 border-b shrink-0 sm:px-6",
             'bg-background'
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
          >
            <PanelLeft className="w-6 h-6" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
          <div className="flex items-center gap-3 ml-auto">
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 h-10 px-2 rounded-full">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={localUser?.avatar ?? undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">{userInitials}</AvatarFallback>
                  </Avatar>
                  {!isMobile && (
                    <div className="flex flex-col text-left">
                      <span className="text-sm font-semibold leading-tight">{userName}</span>
                      <span className="text-xs text-muted-foreground leading-tight">{userRole}</span>
                    </div>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={localUser?.avatar ?? undefined} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">{userInitials}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col space-y-0.5">
                      <p className="text-sm font-semibold leading-none">{userName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{localUser?.email}</p>
                      {userRole && <p className="text-xs leading-none text-primary font-medium">{userRole}</p>}
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/profile')}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto overflow-x-hidden">{children}</div>
      </main>
    </div>
  );
}

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppShell>{children}</AppShell>
    </SidebarProvider>
  );
}
