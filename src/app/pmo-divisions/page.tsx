
'use client';

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { PmoOrgChart } from "@/components/pmo-divisions/pmo-org-chart";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getPmoOrgStructure } from "./actions";

function LoadingSkeleton() {
    return (
        <div className="p-4 sm:p-6 space-y-6">
            <div className="h-10 w-72 bg-muted animate-pulse rounded-lg" />
            <Card>
                <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-16 w-3/4" />
                    <Skeleton className="h-16 w-2/3" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function PmoDivisionsPage() {
    const { hasPermission, loading: authLoading } = useAuth();
    const router = useRouter();
    const [orgStructure, setOrgStructure] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const org = await getPmoOrgStructure();
            setOrgStructure(org);
        } catch (error) {
            console.error("Failed to fetch PMO data", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!authLoading) {
            if (!hasPermission('pmo-divisions:view')) {
                router.replace('/dashboard');
            } else {
                fetchData();
            }
        }
    }, [authLoading, hasPermission, router, fetchData]);

    if (isLoading || authLoading) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="p-4 sm:p-6 space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">PMO Structure</h1>
                <p className="text-muted-foreground mt-1 text-sm">
                    Organizational hierarchy: PMO → Project Managers → Projects
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">PMO Organizational Hierarchy</CardTitle>
                    <CardDescription>
                        Shows all Project Managers and the projects they manage.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <PmoOrgChart projectManagers={orgStructure} />
                </CardContent>
            </Card>
        </div>
    );
}
