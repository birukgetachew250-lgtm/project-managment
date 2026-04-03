'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ProjectsGanttChart } from "@/components/gantt/projects-gantt-chart";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getGanttPageData } from "./actions";
import type { Project } from "@prisma/client";

function LoadingSkeleton() {
    return (
        <div className="p-4 sm:p-6">
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-96 mt-2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-96 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}


export default function GanttPage() {
    const { localUser, hasPermission, loading: authLoading } = useAuth();
    const router = useRouter();
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedProjectId, setSelectedProjectId] = useState<string>('all');

    useEffect(() => {
        if (!authLoading) {
            if (!hasPermission('gantt:view')) {
                router.replace('/dashboard');
                return;
            }
            if (localUser?.id) {
                setIsLoading(true);
                getGanttPageData(localUser.id).then(data => {
                    setProjects(data);
                    setIsLoading(false);
                });
            } else {
                setIsLoading(false);
            }
        }
    }, [localUser, authLoading, hasPermission, router]);

    if (isLoading || authLoading) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="p-4 sm:p-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div>
                            <CardTitle>Projects Gantt Chart</CardTitle>
                            <CardDescription>
                                {selectedProjectId === 'all'
                                    ? 'Timeline of all project milestones. Click a milestone label to view its project.'
                                    : `Milestone timeline for: ${projects.find(p => p.id === selectedProjectId)?.name ?? ''}`}
                            </CardDescription>
                        </div>
                        <div className="shrink-0 w-full sm:w-56">
                            <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Filter by project..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Projects</SelectItem>
                                    {projects.map(p => (
                                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <ProjectsGanttChart
                        projects={selectedProjectId === 'all' ? projects : projects.filter(p => p.id === selectedProjectId)}
                    />
                </CardContent>
            </Card>
        </div>
    );
}
