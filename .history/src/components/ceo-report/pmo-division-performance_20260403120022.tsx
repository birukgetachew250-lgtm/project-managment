
'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Project, ProjectStatus } from '@prisma/client';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { isPast, max as dateMax, parseISO, isAfter } from 'date-fns';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type ProjectWithRelations = Project & {
    status: ProjectStatus;
    projectManager: { id: string; name: string } | null;
    milestones: { tasks: { endDate: string; completedAt: string | null }[] }[];
};

type PmoDivisionPerformanceProps = {
    projects: ProjectWithRelations[];
    projectStatuses: ProjectStatus[];
};

export function PmoDivisionPerformance({ projects, projectStatuses }: PmoDivisionPerformanceProps) {

    const statusMap = useMemo(() => new Map(projectStatuses.map(s => [s.id, s.name])), [projectStatuses]);
    const completedStatusId = useMemo(() => projectStatuses.find(s => s.name === 'Completed')?.id, [projectStatuses]);

    const pmPerformance = useMemo(() => {
        const nonArchivedStatusNames = ['Active', 'Pending', 'Parked'];

        // Group projects by PM
        const pmMap = new Map<string, { id: string; name: string; projects: ProjectWithRelations[] }>();
        for (const project of projects) {
            const pm = project.projectManager;
            if (!pm) continue;
            if (!pmMap.has(pm.id)) {
                pmMap.set(pm.id, { id: pm.id, name: pm.name, projects: [] });
            }
            pmMap.get(pm.id)!.projects.push(project);
        }

        return Array.from(pmMap.values()).map(pm => {
            const pmProjects = pm.projects;
            const pmCompletedProjects = pmProjects.filter(p => p.statusId === completedStatusId);

            const pmOnTimeCount = pmCompletedProjects.filter(project => {
                const allTaskEndDates = project.milestones.flatMap(m => m.tasks.map(t => t.completedAt ? parseISO(t.completedAt) : new Date(0)));
                if (allTaskEndDates.length === 0) return true;
                const lastTaskDate = dateMax(allTaskEndDates);
                return !isAfter(lastTaskDate, parseISO(project.endDate as unknown as string));
            }).length;

            const completionRate = pmCompletedProjects.length > 0 ? (pmOnTimeCount / pmCompletedProjects.length) * 100 : 0;

            const overdueCount = pmProjects.filter(p =>
                nonArchivedStatusNames.includes(p.status.name) && isPast(parseISO(p.endDate as unknown as string))
            ).length;

            const projectsByStatus = pmProjects.reduce((acc, project) => {
                const statusName = statusMap.get(project.statusId) || 'Unknown';
                if (!acc[statusName]) acc[statusName] = [];
                acc[statusName].push(project);
                return acc;
            }, {} as Record<string, ProjectWithRelations[]>);

            return {
                id: pm.id,
                name: pm.name,
                totalProjects: pmProjects.length,
                completionRate,
                overdueCount,
                projectsByStatus,
            };
        }).sort((a, b) => b.totalProjects - a.totalProjects);
    }, [projects, statusMap, completedStatusId]);

    const defaultOpenAccordionItems = useMemo(() => {
        return pmPerformance.filter(pm => pm.totalProjects > 0).map(pm => pm.id);
    }, [pmPerformance]);

    return (
        <Card className="md:col-span-2">
            <CardHeader>
                <CardTitle>PMO Division Performance</CardTitle>
                <CardDescription>A breakdown of key metrics for each PMO division.</CardDescription>
            </CardHeader>
            <CardContent>
              <TooltipProvider>
                <div className="border rounded-md">
                    {/* Header Row - visible on medium screens and up */}
                    <div className="hidden md:flex p-4 bg-muted/50 border-b font-semibold text-sm text-muted-foreground">
                        <div className="flex-1">PMO Division</div>
                        <div className="w-32 text-center">Total Projects</div>
                        <div className="w-32 text-center">Completion Rate</div>
                        <div className="w-32 text-center">Overdue</div>
                    </div>
                    
                    {pmoDivisionPerformance.length > 0 ? (
                        <Accordion type="multiple" defaultValue={defaultOpenAccordionItems} className="w-full">
                            {pmoDivisionPerformance.map(div => (
                                <AccordionItem value={div.id} key={div.id} className="border-b">
                                    <AccordionTrigger className="flex flex-col md:flex-row p-4 hover:bg-muted/30 hover:no-underline text-left">
                                        <div className="flex-1 font-semibold text-base mb-2 md:mb-0">{div.name}</div>
                                        <div className="flex w-full md:w-auto justify-between items-center text-lg font-bold">
                                            <div className="md:w-32 text-center">
                                                <span className="md:hidden text-sm font-medium text-muted-foreground">Total: </span>
                                                {div.totalProjects}
                                            </div>
                                            <div className="md:w-32 text-center">
                                                <span className="md:hidden text-sm font-medium text-muted-foreground">Completion: </span>
                                                {div.completionRate.toFixed(0)}%
                                            </div>
                                            <div className="md:w-32 text-center">
                                                <span className="md:hidden text-sm font-medium text-muted-foreground">Overdue: </span>
                                                {div.overdueCount}
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <div className="p-4 bg-muted/20 space-y-4">
                                            {Object.keys(div.projectsByStatus).length > 0 ? Object.entries(div.projectsByStatus).map(([status, projectList]) => (
                                                <div key={status}>
                                                    <h4 className="font-semibold text-muted-foreground mb-2">{status} ({projectList.length})</h4>
                                                    <div className="pl-4 border-l-2 space-y-2">
                                                        {projectList.map(p => (
                                                            <Tooltip key={p.id}>
                                                              <TooltipTrigger asChild>
                                                                  <Link href={`/projects/${p.id}`} className="block text-sm text-primary hover:underline truncate">
                                                                      {p.name}
                                                                  </Link>
                                                              </TooltipTrigger>
                                                              <TooltipContent>
                                                                  <p>{p.name}</p>
                                                              </TooltipContent>
                                                            </Tooltip>
                                                        ))}
                                                    </div>
                                                </div>
                                            )) : (
                                                 <p className="text-sm text-center text-muted-foreground py-4">No projects to display for this division.</p>
                                            )}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    ) : (
                        <div className="text-center p-8 text-muted-foreground">
                            No PMO divisions found.
                        </div>
                    )}
                </div>
              </TooltipProvider>
            </CardContent>
        </Card>
    );
}
