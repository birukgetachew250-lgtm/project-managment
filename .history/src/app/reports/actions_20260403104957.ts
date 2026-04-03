'use server';

import prisma from '@/lib/db';
import { differenceInDays, endOfDay, isAfter } from 'date-fns';

export async function getReportData(year?: string) {
  const where = year && year !== 'all' ? { workingYear: year } : {};

  const [projects, statuses, departments, pmoDivisions] = await Promise.all([
    prisma.project.findMany({
      where,
      include: {
        status: true,
        pmoDivision: true,
        projectManager: { select: { id: true, name: true } },
        responsibleDepartments: true,
        milestones: {
          include: { tasks: { include: { assignees: { select: { id: true, name: true } } } } },
        },
        blockers: true,
        payments: true,
        teams: { include: { members: true } },
      },
    }),
    prisma.projectStatus.findMany(),
    prisma.department.findMany(),
    prisma.pmoDivision.findMany(),
  ]);

  const now = new Date();

  const projectReports = projects.map(p => {
    const allTasks = p.milestones.flatMap(m => m.tasks);
    const completedTasks = allTasks.filter(t => t.status === 'DONE');
    const inProgressTasks = allTasks.filter(t => t.status === 'IN_PROGRESS');
    const overdueTasks = allTasks.filter(t => t.status !== 'DONE' && isAfter(now, endOfDay(t.endDate)));
    const totalWeight = allTasks.reduce((s, t) => s + t.weight, 0);
    const completedWeight = allTasks.filter(t => t.status === 'DONE').reduce((s, t) => s + t.weight, 0);
    const progress = totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0;
    const isOverdue = p.status.name !== 'Completed' && isAfter(now, endOfDay(p.endDate));
    const daysUntilDeadline = differenceInDays(endOfDay(p.endDate), now);
    const totalPayments = p.payments.reduce((s, pay) => s + Number(pay.amount), 0);
    const approvedPayments = p.payments.filter(pay => pay.status === 'APPROVED').reduce((s, pay) => s + Number(pay.amount), 0);
    const openBlockers = p.blockers.filter(b => b.status === 'OPEN').length;
    const teamSize = p.teams.flatMap(t => t.members).length;

    return {
      id: p.id,
      name: p.name,
      description: p.description,
      status: p.status.name,
      division: p.pmoDivision.name,
      manager: p.projectManager.name,
      departments: p.responsibleDepartments.map(d => d.name).join(', '),
      startDate: p.startDate,
      endDate: p.endDate,
      workingYear: p.workingYear,
      totalTasks: allTasks.length,
      completedTasks: completedTasks.length,
      inProgressTasks: inProgressTasks.length,
      overdueTasks: overdueTasks.length,
      progress,
      isOverdue,
      daysUntilDeadline,
      totalCost: Number(p.totalCost ?? 0),
      currency: p.currency ?? 'ETB',
      totalPayments,
      approvedPayments,
      openBlockers,
      teamSize,
      milestones: p.milestones.length,
    };
  });

  // Summary statistics
  const total = projects.length;
  const byStatus = statuses.map(s => ({
    status: s.name,
    count: projects.filter(p => p.statusId === s.id).length,
  }));
  const byDivision = pmoDivisions.map(d => ({
    division: d.name,
    count: projects.filter(p => p.pmoDivisionId === d.id).length,
  }));
  const overdue = projectReports.filter(p => p.isOverdue).length;
  const avgProgress = total > 0 ? Math.round(projectReports.reduce((s, p) => s + p.progress, 0) / total) : 0;
  const totalBudget = projectReports.reduce((s, p) => s + p.totalCost, 0);
  const approvedBudget = projectReports.reduce((s, p) => s + p.approvedPayments, 0);

  const availableYears = await prisma.project.findMany({
    select: { workingYear: true },
    distinct: ['workingYear'],
    orderBy: { workingYear: 'desc' },
  });

  return JSON.parse(JSON.stringify({
    projects: projectReports,
    summary: { total, byStatus, byDivision, overdue, avgProgress, totalBudget, approvedBudget },
    availableYears: availableYears.map(y => y.workingYear),
    selectedYear: year ?? 'all',
  }));
}
