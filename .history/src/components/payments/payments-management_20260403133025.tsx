
"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Clock, CheckCircle, XCircle, ChevronDown, ChevronRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Badge } from "../ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createPaymentRequest } from "@/app/payments/actions";

type Payment = any;
type ProjectWithRelations = any;

type PaymentsManagementProps = {
  initialProjects: ProjectWithRelations[];
  onDataChange: () => void;
};

const paymentRequestSchema = z.object({
  projectId: z.string().min(1, 'Please select a project.'),
  title: z.string().min(1, 'Title is required.'),
  description: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be positive.'),
  paymentDate: z.date({ required_error: 'Payment date is required.' }),
});
type PaymentRequestValues = z.infer<typeof paymentRequestSchema>;

export function PaymentsManagement({ initialProjects, onDataChange }: PaymentsManagementProps) {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreatePending, startCreateTransition] = useTransition();
  const [isDateOpen, setIsDateOpen] = useState(false);

  const createForm = useForm<PaymentRequestValues>({
    resolver: zodResolver(paymentRequestSchema),
    defaultValues: { projectId: '', title: '', description: '', amount: undefined },
  });

  const onCreateSubmit = (data: PaymentRequestValues) => {
    startCreateTransition(async () => {
      const result = await createPaymentRequest({
        projectId: data.projectId,
        title: data.title,
        description: data.description || null,
        amount: data.amount,
        paymentDate: data.paymentDate.toISOString(),
      });
      if (result.success) {
        toast({ title: 'Payment request created', description: 'Added with Pending status.' });
        setIsCreateOpen(false);
        createForm.reset();
        onDataChange();
      } else {
        toast({ title: 'Error', description: result.error ?? 'Failed to create.', variant: 'destructive' });
      }
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
        case 'PENDING':
            return <Badge variant="secondary" className="bg-amber-500/80 text-white"><Clock className="mr-1 h-3 w-3"/>Pending</Badge>;
        case 'APPROVED':
            return <Badge variant="secondary" className="bg-green-600 text-white"><CheckCircle className="mr-1 h-3 w-3"/>Approved</Badge>;
        case 'REJECTED':
            return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3"/>Rejected</Badge>;
        default:
            return <Badge variant="outline">Unknown</Badge>;
    }
  }

  return (
    <>
      {/* Create Payment Request Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={open => { setIsCreateOpen(open); if (!open) createForm.reset(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Payment Request</DialogTitle>
            <DialogDescription>Create a payment request for a project. It will be submitted for approval.</DialogDescription>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
              <FormField control={createForm.control} name="projectId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Project</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Select project..." /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {initialProjects.map((p: any) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={createForm.control} name="title" render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Title</FormLabel>
                  <FormControl><Input placeholder="e.g. Q2 Milestone Payment" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={createForm.control} name="amount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (ETB)</FormLabel>
                    <FormControl><Input type="number" min={0} step="0.01" placeholder="0.00" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={createForm.control} name="paymentDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Date</FormLabel>
                    <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant="outline" className={cn('w-full pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}>
                            {field.value ? format(field.value, 'MMM dd, yyyy') : <span>Pick a date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={field.value} onSelect={d => { field.onChange(d); setIsDateOpen(false); }} initialFocus />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={createForm.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                  <FormControl><Textarea placeholder="Additional details..." rows={2} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isCreatePending}>
                  {isCreatePending ? 'Submitting...' : 'Submit Request'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Header with button */}
      <div className="flex justify-end mb-4">
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Payment Request
        </Button>
      </div>

      <Accordion type="multiple" className="w-full space-y-4" defaultValue={initialProjects.map((p: any) => p.id)}>
        {initialProjects.map((project: ProjectWithRelations) => {
          const approvedPayments = project.payments.filter((p: any) => p.status === 'APPROVED');
          const totalPaid = approvedPayments.reduce((sum: number, p: any) => sum + parseFloat(p.amount.toString()), 0);
          const projectCost = parseFloat(project.totalCost?.toString() || '0');
          const balance = projectCost - totalPaid;
          const progress = projectCost > 0 ? (totalPaid / projectCost) * 100 : 0;
          const currencySymbol = project.currency === 'USD' ? '$' : 'ETB';
          
          return (
          <AccordionItem value={project.id} key={project.id} className="border rounded-lg bg-background">
            <AccordionTrigger className="p-4 font-semibold text-lg hover:no-underline">
              <div className="flex flex-col md:flex-row w-full items-start md:items-center justify-between gap-2">
                  <span className="text-left flex-1">{project.name}</span>
                  <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="flex flex-col items-end w-48">
                        <span className="text-xs text-muted-foreground">{currencySymbol} {totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / {currencySymbol} {projectCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 pt-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {project.payments.length > 0 ? project.payments.map((payment: Payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">{payment.title}</TableCell>
                        <TableCell>{format(new Date(payment.paymentDate), 'MMM dd, yyyy')}</TableCell>
                        <TableCell>{getStatusBadge(payment.status)}</TableCell>
                        <TableCell className="text-right">{currencySymbol} {parseFloat(payment.amount.toString()).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                      </TableRow>
                  )) : (
                    <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                            No payment schedule defined for this project.
                        </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </AccordionContent>
          </AccordionItem>
        )})}
      </Accordion>
    </>
  );
}
