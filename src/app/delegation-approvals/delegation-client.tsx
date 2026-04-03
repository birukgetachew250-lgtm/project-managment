'use client';

import React, { useState, useTransition } from 'react';
import { format } from 'date-fns';
import { Users, Plus, CheckCircle, XCircle, Clock, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { createDelegation, reviewDelegation } from './actions';
import { Separator } from '@/components/ui/separator';

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  PENDING:  { label: 'Pending',  className: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: Clock },
  APPROVED: { label: 'Approved', className: 'bg-green-100 text-green-700 border-green-200',   icon: CheckCircle },
  REJECTED: { label: 'Rejected', className: 'bg-red-100 text-red-700 border-red-200',         icon: XCircle },
};

const ROLES = ['Project Manager', 'Team Lead', 'Member', 'Admin'];

export function DelegationClient({ delegations, users, projects, currentUserId, isAdmin }: any) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [showCreate, setShowCreate] = useState(false);
  const [reviewModal, setReviewModal] = useState<{ id: string; role: string } | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [form, setForm] = useState({
    delegatedRole: '', reason: '', delegateeId: '', projectId: '', startDate: '', endDate: '',
  });

  const handleCreate = () => {
    if (!form.delegatedRole || !form.reason || !form.delegateeId) {
      toast({ title: 'Missing Fields', description: 'Role, reason, and delegatee are required.', variant: 'destructive' });
      return;
    }
    startTransition(async () => {
      const result = await createDelegation(form);
      if (result.error) {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      } else {
        toast({ title: 'Delegation request submitted' });
        setShowCreate(false);
        setForm({ delegatedRole: '', reason: '', delegateeId: '', projectId: '', startDate: '', endDate: '' });
      }
    });
  };

  const handleReview = (status: 'APPROVED' | 'REJECTED') => {
    if (!reviewModal) return;
    startTransition(async () => {
      const result = await reviewDelegation(reviewModal.id, status, reviewNotes);
      if (result.error) {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      } else {
        toast({ title: `Delegation ${status.toLowerCase()}` });
        setReviewModal(null);
        setReviewNotes('');
      }
    });
  };

  const pending = delegations.filter((d: any) => d.status === 'PENDING');
  const resolved = delegations.filter((d: any) => d.status !== 'PENDING');

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Role Delegations</h1>
            <p className="text-muted-foreground text-sm">Manage project role delegation requests with approval workflow</p>
          </div>
        </div>
        <Button onClick={() => setShowCreate(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Delegation
        </Button>
      </div>

      {pending.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              Pending Approvals ({pending.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pending.map((d: any) => <DelegationCard key={d.id} d={d} onReview={isAdmin ? (id, role) => setReviewModal({ id, role }) : undefined} currentUserId={currentUserId} />)}
          </CardContent>
        </Card>
      )}

      {resolved.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {resolved.map((d: any) => <DelegationCard key={d.id} d={d} currentUserId={currentUserId} />)}
          </CardContent>
        </Card>
      )}

      {delegations.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="font-medium">No delegations yet</p>
          <p className="text-sm mt-1">Create a delegation to temporarily assign your role to another team member.</p>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Role Delegation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Role to Delegate <span className="text-red-500">*</span></Label>
              <Select value={form.delegatedRole} onValueChange={v => setForm(f => ({ ...f, delegatedRole: v }))}>
                <SelectTrigger><SelectValue placeholder="Select role..." /></SelectTrigger>
                <SelectContent>{ROLES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Delegate To <span className="text-red-500">*</span></Label>
              <Select value={form.delegateeId} onValueChange={v => setForm(f => ({ ...f, delegateeId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select user..." /></SelectTrigger>
                <SelectContent>
                  {users.filter((u: any) => u.id !== currentUserId).map((u: any) => (
                    <SelectItem key={u.id} value={u.id}>{u.name} ({u.email})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Project (optional)</Label>
              <Select value={form.projectId} onValueChange={v => setForm(f => ({ ...f, projectId: v }))}>
                <SelectTrigger><SelectValue placeholder="Specific project or all..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>End Date</Label>
                <Input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason <span className="text-red-500">*</span></Label>
              <Textarea placeholder="Explain why you are delegating this role..." rows={3} value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={isPending}>{isPending ? 'Submitting...' : 'Submit Request'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={!!reviewModal} onOpenChange={() => setReviewModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Review Delegation: {reviewModal?.role}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Review Notes (optional)</Label>
              <Textarea placeholder="Add notes about your decision..." rows={3} value={reviewNotes} onChange={e => setReviewNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setReviewModal(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleReview('REJECTED')} disabled={isPending}>Reject</Button>
            <Button onClick={() => handleReview('APPROVED')} disabled={isPending}>Approve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DelegationCard({ d, onReview, currentUserId }: { d: any; onReview?: (id: string, role: string) => void; currentUserId: string }) {
  const StatusIcon = STATUS_CONFIG[d.status]?.icon ?? Clock;
  return (
    <div className="flex flex-col sm:flex-row gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
      <div className="flex items-start gap-3 flex-1">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarImage src={d.delegator?.avatar} />
          <AvatarFallback className="text-xs">{d.delegator?.name?.split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-sm">{d.delegator?.name}</span>
            <span className="text-muted-foreground text-xs">→</span>
            <span className="font-medium text-sm">{d.delegatee?.name}</span>
            <Badge variant="outline" className="text-xs">{d.delegatedRole}</Badge>
            {d.project && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{d.project.name}</Badge>}
          </div>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{d.reason}</p>
          {(d.startDate || d.endDate) && (
            <p className="text-xs text-muted-foreground mt-1">
              {d.startDate ? format(new Date(d.startDate), 'MMM dd') : '—'} → {d.endDate ? format(new Date(d.endDate), 'MMM dd, yyyy') : '—'}
            </p>
          )}
          {d.reviewNotes && (
            <p className="text-xs text-muted-foreground mt-1 italic">"{d.reviewNotes}"</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge className={`text-xs border ${STATUS_CONFIG[d.status]?.className}`}>
          <StatusIcon className="h-3 w-3 mr-1" />
          {STATUS_CONFIG[d.status]?.label}
        </Badge>
        {onReview && d.status === 'PENDING' && (
          <Button size="sm" variant="outline" onClick={() => onReview(d.id, d.delegatedRole)}>
            Review
          </Button>
        )}
      </div>
    </div>
  );
}
