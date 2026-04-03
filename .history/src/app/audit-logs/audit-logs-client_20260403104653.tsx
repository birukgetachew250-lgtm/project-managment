'use client';

import React, { useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { Search, ShieldCheck, User, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const ACTION_COLORS: Record<string, string> = {
  USER_LOGIN: 'bg-blue-100 text-blue-700',
  USER_LOGOUT: 'bg-gray-100 text-gray-600',
  CREATE_PROJECT: 'bg-green-100 text-green-700',
  UPDATE_PROJECT: 'bg-yellow-100 text-yellow-700',
  DELETE_PROJECT: 'bg-red-100 text-red-700',
  CREATE_TASK: 'bg-green-100 text-green-700',
  UPDATE_TASK: 'bg-yellow-100 text-yellow-700',
  ASSIGN_TASK: 'bg-purple-100 text-purple-700',
  APPROVE_TASK: 'bg-emerald-100 text-emerald-700',
  REJECT_TASK: 'bg-red-100 text-red-700',
  APPROVE_PAYMENT: 'bg-emerald-100 text-emerald-700',
  APPROVE_DELEGATION: 'bg-indigo-100 text-indigo-700',
  UPLOAD_ATTACHMENT: 'bg-cyan-100 text-cyan-700',
};

const ENTITIES = ['all', 'User', 'Project', 'Task', 'Milestone', 'Payment', 'Delegation', 'Timeline', 'Attachment'];

export function AuditLogsClient({ logs, total, page, limit, currentSearch, currentEntity }: any) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = React.useState(currentSearch);
  const totalPages = Math.ceil(total / limit);

  const updateSearch = (newSearch: string, newEntity: string, newPage: number) => {
    const params = new URLSearchParams();
    if (newSearch) params.set('search', newSearch);
    if (newEntity && newEntity !== 'all') params.set('entity', newEntity);
    if (newPage > 1) params.set('page', String(newPage));
    startTransition(() => router.push(`/audit-logs?${params.toString()}`));
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <ShieldCheck className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-muted-foreground text-sm">Security and activity trail of all system actions</p>
        </div>
        <div className="ml-auto">
          <Badge variant="outline" className="text-sm">{total.toLocaleString()} records</Badge>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by action, entity, or user..."
                className="pl-9"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && updateSearch(search, currentEntity, 1)}
              />
            </div>
            <Select value={currentEntity || 'all'} onValueChange={val => updateSearch(search, val, 1)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Filter by entity" />
              </SelectTrigger>
              <SelectContent>
                {ENTITIES.map(e => <SelectItem key={e} value={e}>{e === 'all' ? 'All Entities' : e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={() => updateSearch(search, currentEntity, 1)} disabled={isPending}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isPending ? 'animate-spin' : ''}`} />
              Search
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      No audit logs found
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log: any) => (
                    <TableRow key={log.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7">
                            <AvatarImage src={log.user?.avatar} />
                            <AvatarFallback className="text-xs">
                              {log.user?.name?.split(' ').map((n: string) => n[0]).join('') ?? '?'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium leading-none">{log.user?.name}</p>
                            <p className="text-xs text-muted-foreground">{log.user?.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs font-mono px-2 py-1 rounded-full font-semibold ${ACTION_COLORS[log.action] ?? 'bg-gray-100 text-gray-600'}`}>
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{log.entity}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground font-mono max-w-[200px] truncate block">
                          {log.details ? JSON.stringify(log.details).slice(0, 60) : '—'}
                          {JSON.stringify(log.details ?? {}).length > 60 ? '...' : ''}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground font-mono">{log.ipAddress ?? '—'}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {format(new Date(log.createdAt), 'MMM dd, yyyy HH:mm')}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages} ({total.toLocaleString()} total)
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1 || isPending} onClick={() => updateSearch(search, currentEntity, page - 1)}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages || isPending} onClick={() => updateSearch(search, currentEntity, page + 1)}>
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
