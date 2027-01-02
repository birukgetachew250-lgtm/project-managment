
import prisma from "@/lib/db";
import { isPast, max as dateMax, parseISO, isAfter, differenceInDays } from 'date-fns';
import { format } from "date-fns";
import { ProjectStatusChart } from "@/components/dashboard/project-status-chart";
import { PmoDivisionPerformance } from "@/components/ceo-report/pmo-division-performance";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from 'next/link';
import {
  AlertTriangle, BadgeCheck, BarChart3, CheckCircle2,
  CircleAlert, Clock, DollarSign, FolderKanban, ShieldAlert, TrendingUp,
} from "lucide-react";

export const dynamic = 'force-dynamic';

function formatCurrency(amount: number) {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(2)}B ETB`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M ETB`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(0)}K ETB`;
  return `${amount.toLocaleString()} ETB`;
}

export default async function CEOReportPage() {
  const [projects, projectStatuses] = await Promise.all([
    prisma.project.findMany({
      include: {
        status: true,
        projectManager: true,
        milestones: { include: { tasks: true } },
        blockers: { where: { status: 'OPEN' } },
        payments: true,
        teams: { include: { members: true } },
      },
      orderBy: { endDate: 'asc' },
    }),
    prisma.projectStatus.findMany(),
  ]);

  const completedStatusId = projectStatuses.find(s => s.name === 'Completed')?.id;
  const nonArchivedStatuses = ['Active', 'Pending', 'Parked'];

  // Per-project calculations
  const enrichedProjects = projects.map(p => {
    const allTasks = p.milestones.flatMap(m => m.tasks);
    const completedTasks = allTasks.filter(t => t.status === 'DONE' || t.completedAt !== null);
    const overdueTasks = allTasks.filter(t => t.status !== 'DONE' && !t.completedAt && isPast(t.endDate));
    const completedMilestones = p.milestones.filter(m =>
      m.tasks.length > 0 && m.tasks.every(t => t.status === 'DONE' || t.completedAt !== null)
    ).length;
    const progress = allTasks.length > 0 ? Math.round((completedTasks.length / allTasks.length) * 100) : 0;
    const isOverdue = nonArchivedStatuses.includes(p.status.name) && isPast(p.endDate);
    const daysUntilDeadline = differenceInDays(p.endDate, new Date());
    const totalBudget = Number(p.totalCost ?? 0);
    const approvedPayments = p.payments
      .filter(pay => pay.status === 'APPROVED')
      .reduce((s, pay) => s + Number(pay.amount), 0);
    const budgetUtilization = totalBudget > 0 ? Math.min(100, Math.round((approvedPayments / totalBudget) * 100)) : 0;
    const teamSize = new Set(p.teams.flatMap(t => t.members.map(m => m.id))).size;
    return { ...p, allTasks, completedTasks, overdueTasks, completedMilestones, progress, isOverdue, daysUntilDeadline, totalBudget, approvedPayments, budgetUtilization, teamSize };
  });

  // Portfolio KPIs
  const totalProjects = enrichedProjects.length;
  const activeProjects = enrichedProjects.filter(p => p.status.name === 'Active');
  const completedProjects = enrichedProjects.filter(p => p.statusId === completedStatusId);
  const overdueProjects = enrichedProjects.filter(p => p.isOverdue);
  const totalOpenBlockers = enrichedProjects.reduce((s, p) => s + p.blockers.length, 0);

  const onTimeProjectsCount = completedProjects.filter(project => {
    const endDates = project.milestones.flatMap(m => m.tasks.map(t => t.completedAt ? parseISO(t.completedAt.toISOString()) : new Date(0)));
    if (endDates.length === 0) return true;
    const lastTaskDate = dateMax(endDates);
    return !isAfter(lastTaskDate, project.endDate);
  }).length;
  const onTimeRate = completedProjects.length > 0 ? Math.round((onTimeProjectsCount / completedProjects.length) * 100) : 0;

  // Financial
  const portfolioTotalBudget = enrichedProjects.reduce((s, p) => s + p.totalBudget, 0);
  const portfolioApproved = enrichedProjects.reduce((s, p) => s + p.approvedPayments, 0);
  const financialUtilization = portfolioTotalBudget > 0 ? Math.round((portfolioApproved / portfolioTotalBudget) * 100) : 0;

  // Overall task progress
  const allTasksCount = enrichedProjects.reduce((s, p) => s + p.allTasks.length, 0);
  const allCompletedCount = enrichedProjects.reduce((s, p) => s + p.completedTasks.length, 0);
  const overallProgress = allTasksCount > 0 ? Math.round((allCompletedCount / allTasksCount) * 100) : 0;

  // At-risk projects
  const atRiskProjects = enrichedProjects.filter(p =>
    p.status.name === 'Active' && (p.isOverdue || p.blockers.length > 0)
  ).sort((a, b) => (b.blockers.length - a.blockers.length) || (a.daysUntilDeadline - b.daysUntilDeadline));

  const serializableProjects = JSON.parse(JSON.stringify(projects));

  const statusColorMap: Record<string, string> = {
    Active: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    Completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    Pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    Parked: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
    Cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  };

  return (
    <div className="min-h-screen bg-muted/20">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-[#6B0E24] via-[#D02149] to-[#9B1535] text-white px-6 py-10">
        <div className="max-w-screen-xl mx-auto flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-red-200 text-xs font-semibold uppercase tracking-widest mb-2">
              Zemen Bank — Enterprise PMO
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">Executive Portfolio Report</h1>
            <p className="text-red-100 mt-2 text-sm max-w-2xl">
              Comprehensive overview of portfolio health, financial status, project delivery performance, and risk indicators across all initiatives.
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0 bg-white/10 rounded-xl px-5 py-3 border border-white/20 backdrop-blur-sm">
            <p className="text-red-200 text-xs font-medium">Report Generated</p>
            <p className="text-white font-bold text-lg">{format(new Date(), 'dd MMMM yyyy')}</p>
            <p className="text-red-200 text-xs mt-0.5">{format(new Date(), "HH:mm 'EAT (UTC+3)'")} </p>
          </div>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto p-4 sm:p-6 space-y-6">

        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 -mt-8">
          {[
            { label: 'Total Projects', value: totalProjects, icon: FolderKanban, color: 'border-t-slate-500', iconColor: 'text-slate-500', valColor: '' },
            { label: 'Active', value: activeProjects.length, icon: TrendingUp, color: 'border-t-blue-500', iconColor: 'text-blue-500', valColor: 'text-blue-600' },
            { label: 'Completed', value: completedProjects.length, icon: CheckCircle2, color: 'border-t-emerald-500', iconColor: 'text-emerald-500', valColor: 'text-emerald-600' },
            { label: 'Overdue', value: overdueProjects.length, icon: AlertTriangle, color: 'border-t-red-500', iconColor: 'text-red-500', valColor: 'text-red-600' },
            { label: 'Open Blockers', value: totalOpenBlockers, icon: ShieldAlert, color: 'border-t-orange-500', iconColor: 'text-orange-500', valColor: 'text-orange-600' },
            { label: 'On-Time Rate', value: completedProjects.length > 0 ? `${onTimeRate}%` : '—', icon: BadgeCheck, color: 'border-t-primary', iconColor: 'text-primary', valColor: 'text-primary' },
          ].map(kpi => (
            <Card key={kpi.label} className={`border-t-4 ${kpi.color} shadow-md bg-white dark:bg-card`}>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center justify-between mb-2">
                  <kpi.icon className={`w-4 h-4 ${kpi.iconColor}`} />
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{kpi.label}</span>
                </div>
                <p className={`text-2xl font-bold ${kpi.valColor}`}>{kpi.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Portfolio Health + Financial + Status Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Status Donut Chart */}
          <Card className="shadow-sm">
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" /> Portfolio Health
              </CardTitle>
              <CardDescription className="text-xs">Distribution by project status</CardDescription>
            </CardHeader>
            <CardContent>
              <ProjectStatusChart projects={serializableProjects} projectStatuses={projectStatuses} />
            </CardContent>
          </Card>

          {/* Financial Overview */}
          <Card className="shadow-sm">
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-blue-500" /> Financial Overview
              </CardTitle>
              <CardDescription className="text-xs">Budget vs approved disbursements</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Total Portfolio Budget</span>
                  <span className="font-bold">{formatCurrency(portfolioTotalBudget)}</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="h-2 rounded-full bg-blue-400" style={{ width: '100%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Approved Disbursements</span>
                  <span className="font-bold text-green-600">{formatCurrency(portfolioApproved)}</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="h-2 rounded-full bg-green-500" style={{ width: `${financialUtilization}%` }} />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">{financialUtilization}% of total budget disbursed</p>
              </div>
              <div className="border-t pt-3 grid grid-cols-2 gap-3">
                <div className="bg-muted/50 rounded-lg p-2 text-center">
                  <p className="text-[10px] text-muted-foreground">Remaining</p>
                  <p className="font-bold text-sm">{formatCurrency(portfolioTotalBudget - portfolioApproved)}</p>
                </div>
                <div className="bg-muted/50 rounded-lg p-2 text-center">
                  <p className="text-[10px] text-muted-foreground">Task Completion</p>
                  <p className="font-bold text-sm">{overallProgress}%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Breakdown Bars */}
          <Card className="shadow-sm">
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" /> Status Breakdown
              </CardTitle>
              <CardDescription className="text-xs">Projects by lifecycle stage</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              {projectStatuses.map(s => {
                const count = projects.filter(p => p.statusId === s.id).length;
                const pct = totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0;
                const barColors: Record<string, string> = {
                  Active: 'bg-blue-500', Completed: 'bg-emerald-500',
                  Pending: 'bg-yellow-400', Parked: 'bg-gray-400', Cancelled: 'bg-red-400',
                };
                return (
                  <div key={s.id}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium">{s.name}</span>
                      <span className="text-xs text-muted-foreground">{count} · {pct}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className={`h-2 rounded-full ${barColors[s.name] ?? 'bg-primary'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* PM Performance (full width) */}
        <PmoDivisionPerformance
          projects={serializableProjects}
          projectStatuses={projectStatuses}
        />

        {/* Complete Project Pipeline */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-primary" /> Complete Project Pipeline
            </CardTitle>
            <CardDescription>
              All {totalProjects} projects sorted by deadline — click any row to view details
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="min-w-[200px]">Project</TableHead>
                    <TableHead>Manager</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="min-w-[140px]">Progress</TableHead>
                    <TableHead className="text-center">Tasks</TableHead>
                    <TableHead className="text-center">Milestones</TableHead>
                    <TableHead className="text-center">Blockers</TableHead>
                    <TableHead>Budget Use</TableHead>
                    <TableHead>Deadline</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrichedProjects.map(p => (
                    <TableRow
                      key={p.id}
                      className={`hover:bg-muted/40 ${p.isOverdue ? 'bg-red-50/40 dark:bg-red-950/20' : ''}`}
                    >
                      <TableCell>
                        <Link href={`/projects/${p.id}`} className="font-medium text-sm hover:underline hover:text-primary">
                          {p.name}
                        </Link>
                        <p className="text-xs text-muted-foreground mt-0.5">{p.workingYear}</p>
                      </TableCell>
                      <TableCell className="text-sm whitespace-nowrap">{p.projectManager?.name ?? '—'}</TableCell>
                      <TableCell>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColorMap[p.status.name] ?? 'bg-muted text-muted-foreground'}`}>
                          {p.status.name}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={p.progress} className="h-1.5 w-20" />
                          <span className="text-xs font-semibold w-8">{p.progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        <span className="font-medium">{p.completedTasks.length}</span>
                        <span className="text-muted-foreground">/{p.allTasks.length}</span>
                        {p.overdueTasks.length > 0 && (
                          <Badge variant="destructive" className="ml-1 text-xs px-1 py-0">{p.overdueTasks.length}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        <span className="font-medium">{p.completedMilestones}</span>
                        <span className="text-muted-foreground">/{p.milestones.length}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        {p.blockers.length > 0 ? (
                          <Badge variant="destructive" className="text-xs">{p.blockers.length}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-xs">
                          <span className={p.budgetUtilization > 90 ? 'text-red-600 font-bold' : 'font-medium'}>
                            {p.budgetUtilization}%
                          </span>
                          <p className="text-muted-foreground">{formatCurrency(p.approvedPayments)}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {p.isOverdue ? (
                          <div className="text-xs font-semibold text-red-600 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            {Math.abs(p.daysUntilDeadline)}d late
                          </div>
                        ) : p.status.name !== 'Completed' && p.daysUntilDeadline <= 30 ? (
                          <div className="text-xs text-orange-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {p.daysUntilDeadline}d left
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            {format(p.endDate, 'dd MMM yy')}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* At-Risk Projects */}
        {atRiskProjects.length > 0 && (
          <Card className="border-red-200 dark:border-red-900 shadow-sm">
            <CardHeader className="bg-red-50/60 dark:bg-red-950/20 rounded-t-lg border-b border-red-100 dark:border-red-900">
              <CardTitle className="text-base flex items-center gap-2 text-red-700 dark:text-red-400">
                <CircleAlert className="w-4 h-4" /> At-Risk Projects — Immediate Attention Required
              </CardTitle>
              <CardDescription>
                {atRiskProjects.length} active project{atRiskProjects.length !== 1 ? 's' : ''} with overdue deadline or open blockers
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Project Manager</TableHead>
                    <TableHead className="text-center">Deadline Status</TableHead>
                    <TableHead className="text-center">Open Blockers</TableHead>
                    <TableHead className="text-center">Progress</TableHead>
                    <TableHead>Severity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {atRiskProjects.map(p => {
                    const daysLate = Math.abs(p.daysUntilDeadline);
                    const severity =
                      p.blockers.length >= 3 || (p.isOverdue && daysLate > 30) ? 'Critical' :
                      p.blockers.length >= 1 || (p.isOverdue && daysLate > 7) ? 'High' : 'Medium';
                    const severityColor = {
                      Critical: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
                      High: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
                      Medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
                    }[severity];
                    return (
                      <TableRow key={p.id} className="hover:bg-red-50/30 dark:hover:bg-red-950/10">
                        <TableCell>
                          <Link href={`/projects/${p.id}`} className="font-medium text-sm hover:underline hover:text-primary">
                            {p.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm">{p.projectManager?.name ?? '—'}</TableCell>
                        <TableCell className="text-center">
                          {p.isOverdue ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
                              <AlertTriangle className="w-3 h-3" /> {daysLate}d overdue
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">{format(p.endDate, 'dd MMM yyyy')}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {p.blockers.length > 0 ? (
                            <Badge variant="destructive" className="text-xs">{p.blockers.length}</Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center gap-2 justify-center">
                            <Progress value={p.progress} className="h-1.5 w-16" />
                            <span className="text-xs font-medium">{p.progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${severityColor}`}>
                            {severity}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {atRiskProjects.length === 0 && (
          <Card className="border-emerald-200 dark:border-emerald-900 shadow-sm">
            <CardContent className="py-8 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">No At-Risk Projects</p>
              <p className="text-sm text-muted-foreground mt-1">All active projects are on track with no open blockers.</p>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}


const LinkWrapper = ({ href, count, children }: { href: string; count: number; children: React.ReactNode }) => {
    if (count > 0) {
        return <Link href={href} className="cursor-pointer">{children}</Link>;
    }
    return <>{children}</>;
};

export default async function CEOReportPage() {
    const [projects, projectStatuses] = await Promise.all([
        prisma.project.findMany({
            include: {
                status: true,
                projectManager: true,
                milestones: {
                    include: {
                        tasks: true,
                    },
                },
                blockers: {
                    where: { status: 'OPEN' }
                },
            },
        }),
        prisma.projectStatus.findMany(),
    ]);

    const completedStatusId = projectStatuses.find(s => s.name === 'Completed')?.id;
    const activeStatusId = projectStatuses.find(s => s.name === 'Active')?.id;

    // KPI Calculations
    const totalActiveProjects = projects.filter(p => p.status.name === 'Active').length;
    const totalOpenBlockers = projects.reduce((acc, p) => acc + p.blockers.length, 0);
    
    const nonArchivedStatuses = ['Active', 'Pending', 'Parked'];
    const overdueProjects = projects.filter(p => 
        nonArchivedStatuses.includes(p.status.name) && isPast(p.endDate)
    );
    const totalOverdueProjects = overdueProjects.length;

    const completedProjects = projects.filter(p => p.statusId === completedStatusId);
    
    // An on-time project is a completed project where the last task was finished on or before the project's planned end date.
    const onTimeProjectsCount = completedProjects.filter(project => {
        const allTaskEndDates = project.milestones.flatMap(m => m.tasks.map(t => t.completedAt ? parseISO(t.completedAt.toISOString()) : new Date(0)));
        if (allTaskEndDates.length === 0) return true; // No tasks, considered on-time.
        const lastTaskDate = dateMax(allTaskEndDates);
        return !isAfter(lastTaskDate, project.endDate);
    }).length;
    
    const overallCompletionRate = completedProjects.length > 0 
        ? (onTimeProjectsCount / completedProjects.length) * 100 
        : 0;

    // At-Risk Projects
    const atRiskProjects = projects.filter(p => 
        p.status.name === 'Active' && (isPast(p.endDate) || p.blockers.length > 0)
    ).sort((a,b) => b.blockers.length - a.blockers.length || a.endDate.getTime() - b.endDate.getTime());

    const serializableProjects = JSON.parse(JSON.stringify(projects));

    return (
        <div className="p-4 sm:p-6 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="text-3xl">Portfolio Overview</CardTitle>
                    <CardDescription>A high-level summary of the entire project portfolio's health and performance.</CardDescription>
                </CardHeader>
            </Card>

            {/* KPIs */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <LinkWrapper href="/projects" count={totalActiveProjects}>
                    <Card className="hover:bg-muted/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{totalActiveProjects}</div>
                            <p className="text-xs text-muted-foreground">Projects currently in progress</p>
                        </CardContent>
                    </Card>
                </LinkWrapper>
                <LinkWrapper href="/reports?type=on-time" count={onTimeProjectsCount}>
                    <Card className="hover:bg-muted/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">On-Time Completion Rate</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                 {completedProjects.length > 0 ? `${Math.round(overallCompletionRate)}%` : 'N/A'}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {completedProjects.length > 0 ? 'Of all completed projects' : 'No projects completed yet'}
                            </p>
                        </CardContent>
                    </Card>
                </LinkWrapper>
                <LinkWrapper href="/reports?type=overdue" count={totalOverdueProjects}>
                    <Card className="hover:bg-muted/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Overdue Projects</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{totalOverdueProjects}</div>
                            <p className="text-xs text-muted-foreground">Active projects past their deadline</p>
                        </CardContent>
                    </Card>
                </LinkWrapper>
                <LinkWrapper href="/reports?type=active-blockers" count={totalOpenBlockers}>
                    <Card className="hover:bg-muted/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Open Blockers</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{totalOpenBlockers}</div>
                            <p className="text-xs text-muted-foreground">Issues impeding project progress</p>
                        </CardContent>
                    </Card>
                </LinkWrapper>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                 {/* Portfolio Health Chart */}
                <Card className="md:col-span-1">
                    <CardHeader>
                        <CardTitle>Portfolio Health</CardTitle>
                        <CardDescription>Distribution of projects by status.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ProjectStatusChart projects={serializableProjects} projectStatuses={projectStatuses} />
                    </CardContent>
                </Card>

                {/* PMO Division Performance */}
                <PmoDivisionPerformance 
                    projects={serializableProjects}
                    projectStatuses={projectStatuses}
                />
            </div>

            {/* At-Risk Projects */}
            <Card>
                <CardHeader>
                    <CardTitle>At-Risk Projects</CardTitle>
                    <CardDescription>Projects that are overdue or have open blockers requiring attention.</CardDescription>
                </CardHeader>
                <CardContent>
                    {atRiskProjects.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Project</TableHead>
                                    <TableHead>Project Manager</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead className="text-center">Reason for Risk</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {atRiskProjects.map(p => (
                                    <TableRow key={p.id}>
                                        <TableCell className="font-medium">
                                            <Link href={`/projects/${p.id}`} className="hover:underline">{p.name}</Link>
                                        </TableCell>
                                        <TableCell>{p.projectManager?.name ?? 'N/A'}</TableCell>
                                        <TableCell>{format(p.endDate, 'MMM dd, yyyy')}</TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {isPast(p.endDate) && (
                                                    <Badge variant="destructive" className="flex items-center gap-1">
                                                        <AlertTriangle className="w-3 h-3"/> Overdue
                                                    </Badge>
                                                )}
                                                {p.blockers.length > 0 && (
                                                    <Badge variant="destructive" className="flex items-center gap-1">
                                                        <ShieldAlert className="w-3 h-3"/> {p.blockers.length} Blocker(s)
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-muted-foreground text-center py-8">No at-risk projects found. Great job!</p>
                    )}
                </CardContent>
            </Card>

        </div>
    );
}
