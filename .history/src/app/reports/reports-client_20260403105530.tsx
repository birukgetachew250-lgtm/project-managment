'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  Search,
  Filter,
} from 'lucide-react';
import { format } from 'date-fns';

type ProjectReport = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  division: string;
  manager: string;
  departments: string;
  startDate: string;
  endDate: string;
  workingYear: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  progress: number;
  isOverdue: boolean;
  daysUntilDeadline: number;
  totalCost: number;
  currency: string;
  totalPayments: number;
  approvedPayments: number;
  openBlockers: number;
  teamSize: number;
  milestones: number;
};

type ReportData = {
  projects: ProjectReport[];
  summary: {
    total: number;
    byStatus: { status: string; count: number }[];
    byDivision: { division: string; count: number }[];
    overdue: number;
    avgProgress: number;
    totalBudget: number;
    approvedBudget: number;
  };
  availableYears: string[];
  selectedYear: string;
};

const STATUS_COLORS: Record<string, string> = {
  Active: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  Completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  Pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  Parked: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
  Cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

function formatCurrency(amount: number, currency = 'ETB') {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: currency === 'ETB' ? 'ETB' : 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

function DeadlineBadge({ project }: { project: ProjectReport }) {
  if (project.status === 'Completed') return null;
  if (project.isOverdue) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
        <AlertTriangle className="w-3 h-3" /> Overdue {Math.abs(project.daysUntilDeadline)}d
      </span>
    );
  }
  if (project.daysUntilDeadline <= 30) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-500 dark:text-orange-400">
        <Clock className="w-3 h-3" /> {project.daysUntilDeadline}d left
      </span>
    );
  }
  return (
    <span className="text-xs text-muted-foreground">
      {project.daysUntilDeadline}d left
    </span>
  );
}

export function ReportsClient({ data }: { data: ReportData }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [divisionFilter, setDivisionFilter] = useState('all');

  const changeYear = (year: string) => {
    router.push(`/reports?year=${year}`);
  };

  const filteredProjects = data.projects.filter(p => {
    const matchesSearch =
      search === '' ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.manager.toLowerCase().includes(search.toLowerCase()) ||
      p.departments.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesDivision = divisionFilter === 'all' || p.division === divisionFilter;
    return matchesSearch && matchesStatus && matchesDivision;
  });

  const exportCSV = useCallback(() => {
    const headers = [
      'Project', 'Status', 'Division', 'Manager', 'Departments',
      'Start Date', 'End Date', 'Progress (%)', 'Total Tasks', 'Completed',
      'In Progress', 'Overdue Tasks', 'Open Blockers', 'Team Size',
      'Total Budget', 'Approved Payments', 'Deadline Status',
    ];
    const rows = filteredProjects.map(p => [
      p.name,
      p.status,
      p.division,
      p.manager,
      p.departments,
      format(new Date(p.startDate), 'yyyy-MM-dd'),
      format(new Date(p.endDate), 'yyyy-MM-dd'),
      p.progress,
      p.totalTasks,
      p.completedTasks,
      p.inProgressTasks,
      p.overdueTasks,
      p.openBlockers,
      p.teamSize,
      p.totalCost,
      p.approvedPayments,
      p.isOverdue ? 'Overdue' : `${p.daysUntilDeadline}d remaining`,
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-report-${data.selectedYear}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredProjects, data.selectedYear]);

  const exportExcel = useCallback(async () => {
    const XLSX = await import('xlsx');
    const wsData = [
      ['Project Report', `Year: ${data.selectedYear}`, `Generated: ${new Date().toLocaleString()}`],
      [],
      [
        'Project', 'Status', 'Division', 'Manager', 'Departments',
        'Start Date', 'End Date', 'Progress (%)', 'Total Tasks', 'Completed',
        'In Progress', 'Overdue Tasks', 'Open Blockers', 'Team Size',
        'Total Budget', 'Approved Payments',
      ],
      ...filteredProjects.map(p => [
        p.name, p.status, p.division, p.manager, p.departments,
        format(new Date(p.startDate), 'yyyy-MM-dd'),
        format(new Date(p.endDate), 'yyyy-MM-dd'),
        p.progress, p.totalTasks, p.completedTasks, p.inProgressTasks,
        p.overdueTasks, p.openBlockers, p.teamSize, p.totalCost, p.approvedPayments,
      ]),
      [],
      ['Summary'],
      ['Total Projects', data.summary.total],
      ['Overdue Projects', data.summary.overdue],
      ['Avg Progress', `${data.summary.avgProgress}%`],
      ['Total Budget', data.summary.totalBudget],
      ['Approved Payments', data.summary.approvedBudget],
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Projects');
    XLSX.writeFile(wb, `project-report-${data.selectedYear}-${Date.now()}.xlsx`);
  }, [filteredProjects, data.selectedYear, data.summary]);

  const exportPDF = useCallback(async () => {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF({ orientation: 'landscape' });

    // Header
    doc.setFillColor(208, 33, 73);
    doc.rect(0, 0, doc.internal.pageSize.width, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text('Zemen Bank EPMO — Project Report', 14, 13);
    doc.setFontSize(10);
    doc.text(`Year: ${data.selectedYear} | Generated: ${new Date().toLocaleString()}`, doc.internal.pageSize.width - 14, 13, { align: 'right' });

    // Summary row
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.text(
      `Total Projects: ${data.summary.total}  |  Overdue: ${data.summary.overdue}  |  Avg Progress: ${data.summary.avgProgress}%  |  Total Budget: ${data.summary.totalBudget.toLocaleString()} ETB`,
      14, 28,
    );

    autoTable(doc, {
      startY: 34,
      head: [['Project', 'Status', 'Division', 'Manager', 'Progress', 'Tasks', 'Deadline', 'Budget']],
      body: filteredProjects.map(p => [
        p.name,
        p.status,
        p.division,
        p.manager,
        `${p.progress}%`,
        `${p.completedTasks}/${p.totalTasks}`,
        p.isOverdue ? `Overdue ${Math.abs(p.daysUntilDeadline)}d` : `${p.daysUntilDeadline}d left`,
        `${(p.totalCost / 1_000_000).toFixed(1)}M ETB`,
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [208, 33, 73], textColor: 255 },
      alternateRowStyles: { fillColor: [250, 245, 246] },
    });

    doc.save(`project-report-${data.selectedYear}-${Date.now()}.pdf`);
  }, [filteredProjects, data.selectedYear, data.summary]);

  const uniqueStatuses = Array.from(new Set(data.projects.map(p => p.status)));
  const uniqueDivisions = Array.from(new Set(data.projects.map(p => p.division)));

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-primary" />
            Project Reports
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive portfolio analysis and export
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={data.selectedYear} onValueChange={changeYear}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              {data.availableYears.map(y => (
                <SelectItem key={y} value={y}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportCSV}>
            <FileText className="w-4 h-4 mr-1" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportExcel}>
            <FileSpreadsheet className="w-4 h-4 mr-1" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={exportPDF}>
            <Download className="w-4 h-4 mr-1" /> PDF
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="col-span-1">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total</p>
              <FolderKanban className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold mt-1">{data.summary.total}</p>
            <p className="text-xs text-muted-foreground">Projects</p>
          </CardContent>
        </Card>
        <Card className="col-span-1">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Overdue</p>
              <AlertTriangle className="w-4 h-4 text-destructive" />
            </div>
            <p className="text-2xl font-bold mt-1 text-destructive">{data.summary.overdue}</p>
            <p className="text-xs text-muted-foreground">Past deadline</p>
          </CardContent>
        </Card>
        <Card className="col-span-1">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Avg Progress</p>
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold mt-1">{data.summary.avgProgress}%</p>
            <p className="text-xs text-muted-foreground">Completion</p>
          </CardContent>
        </Card>
        <Card className="col-span-1">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Completed</p>
              <CheckCircle2 className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold mt-1">
              {data.summary.byStatus.find(s => s.status === 'Completed')?.count ?? 0}
            </p>
            <p className="text-xs text-muted-foreground">Projects done</p>
          </CardContent>
        </Card>
        <Card className="col-span-1">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Budget</p>
              <DollarSign className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-lg font-bold mt-1">
              {(data.summary.totalBudget / 1_000_000).toFixed(1)}M
            </p>
            <p className="text-xs text-muted-foreground">ETB total</p>
          </CardContent>
        </Card>
        <Card className="col-span-1">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Disbursed</p>
              <DollarSign className="w-4 h-4 text-orange-500" />
            </div>
            <p className="text-lg font-bold mt-1">
              {(data.summary.approvedBudget / 1_000_000).toFixed(1)}M
            </p>
            <p className="text-xs text-muted-foreground">ETB approved</p>
          </CardContent>
        </Card>
      </div>

      {/* Status & Division Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">By Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.summary.byStatus.map(({ status, count }) => (
              <div key={status} className="flex items-center gap-3">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[status] ?? 'bg-muted text-muted-foreground'}`}>
                  {status}
                </span>
                <div className="flex-1">
                  <Progress
                    value={data.summary.total > 0 ? (count / data.summary.total) * 100 : 0}
                    className="h-2"
                  />
                </div>
                <span className="text-sm font-bold w-6 text-right">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">By PMO Division</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.summary.byDivision.map(({ division, count }) => (
              <div key={division} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-32 truncate" title={division}>{division}</span>
                <div className="flex-1">
                  <Progress
                    value={data.summary.total > 0 ? (count / data.summary.total) * 100 : 0}
                    className="h-2"
                  />
                </div>
                <span className="text-sm font-bold w-6 text-right">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Project Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base">Project Details</CardTitle>
              <CardDescription>{filteredProjects.length} of {data.projects.length} projects</CardDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  className="pl-8 h-8 w-[180px]"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 w-[120px]">
                  <Filter className="w-3 h-3 mr-1" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {uniqueStatuses.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={divisionFilter} onValueChange={setDivisionFilter}>
                <SelectTrigger className="h-8 w-[140px]">
                  <SelectValue placeholder="Division" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Divisions</SelectItem>
                  {uniqueDivisions.map(d => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Division</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead className="w-36">Progress</TableHead>
                  <TableHead className="text-center">Tasks</TableHead>
                  <TableHead className="text-center">Blockers</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Deadline</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No projects match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProjects.map(project => (
                    <TableRow
                      key={project.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => router.push(`/projects/${project.id}`)}
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm leading-tight">{project.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{project.departments || '—'}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[project.status] ?? 'bg-muted text-muted-foreground'}`}>
                          {project.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{project.division}</TableCell>
                      <TableCell className="text-sm">{project.manager}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={project.progress} className="h-1.5 flex-1" />
                          <span className="text-xs font-medium w-10 text-right">{project.progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        <span className="font-medium">{project.completedTasks}</span>
                        <span className="text-muted-foreground">/{project.totalTasks}</span>
                        {project.overdueTasks > 0 && (
                          <Badge variant="destructive" className="ml-1 text-xs px-1 py-0">
                            {project.overdueTasks}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {project.openBlockers > 0 ? (
                          <Badge variant="destructive" className="text-xs">{project.openBlockers}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm whitespace-nowrap">
                        {(project.totalCost / 1_000_000).toFixed(1)}M {project.currency}
                      </TableCell>
                      <TableCell>
                        <div>
                          <DeadlineBadge project={project} />
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {format(new Date(project.endDate), 'MMM d, yyyy')}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
