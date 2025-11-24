
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format, subDays } from 'date-fns';
import { Calendar as CalendarIcon, Loader2, Printer, FileText, DollarSign, ShoppingCart } from 'lucide-react';
import { DateRange } from 'react-day-picker';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { generateReportAction } from '@/app/actions';
import type { ReportData } from '@/services/analytics-service';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';
import type { OrderStatus } from '@/services/order-service';

const reportFormSchema = z.object({
  dateRange: z.object({
    from: z.date({ required_error: 'A start date is required.' }),
    to: z.date({ required_error: 'An end date is required.' }),
  }),
});

function StatusBadge({ status }: { status: OrderStatus }) {
    const statusClasses = {
        'Pending': 'bg-yellow-100 text-yellow-800 border-yellow-300',
        'Shipped': 'bg-blue-100 text-blue-800 border-blue-300',
        'Delivered': 'bg-green-100 text-green-800 border-green-300',
        'Cancelled': 'bg-gray-100 text-gray-800 border-gray-300',
        'Return Requested': 'bg-orange-100 text-orange-800 border-orange-300',
        'Returned': 'bg-purple-100 text-purple-800 border-purple-300',
        'Return Denied': 'bg-red-100 text-red-800 border-red-300',
    };
    return <Badge className={cn('capitalize text-xs', statusClasses[status])}>{status}</Badge>;
}


export default function ReportGenerator() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof reportFormSchema>>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      dateRange: {
        from: subDays(new Date(), 29),
        to: new Date(),
      },
    },
  });

  async function onSubmit(values: z.infer<typeof reportFormSchema>) {
    setLoading(true);
    setReport(null);
    const result = await generateReportAction(values.dateRange);
    if (result) {
      setReport(result);
    } else {
      toast({
        variant: 'destructive',
        title: 'Error Generating Report',
        description: 'Could not fetch sales data. Please try again.',
      });
    }
    setLoading(false);
  }

  return (
    <div className="space-y-6">
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>Sales Report Generator</CardTitle>
          <CardDescription>Select a date range to generate a sales report.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="dateRange"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date range</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="date"
                          variant="outline"
                          className={cn('w-[300px] justify-start text-left font-normal', !field.value.from && 'text-muted-foreground')}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {field.value?.from ? (
                            field.value.to ? (
                              <>
                                {format(field.value.from, 'LLL dd, y')} - {format(field.value.to, 'LLL dd, y')}
                              </>
                            ) : (
                              format(field.value.from, 'LLL dd, y')
                            )
                          ) : (
                            <span>Pick a date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={field.value.from}
                          selected={field.value}
                          onSelect={field.onChange as (range: DateRange | undefined) => void}
                          numberOfMonths={2}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generate Report
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {report && (
        <Card id="report-section" className="print:shadow-none print:border-none">
          <CardHeader className="flex-row items-center justify-between">
            <div>
                <CardTitle className="text-2xl flex items-center gap-2"><FileText /> Sales Report</CardTitle>
                <CardDescription>
                    For period: {format(new Date(report.startDate), 'PPP')} to {format(new Date(report.endDate), 'PPP')}
                </CardDescription>
            </div>
            <Button variant="outline" onClick={() => window.print()} className="print:hidden">
              <Printer className="mr-2 h-4 w-4" /> Print Report
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 mb-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">${report.totalRevenue.toFixed(2)}</div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{report.totalOrders}</div>
                    </CardContent>
                </Card>
            </div>

            <h3 className="text-lg font-semibold mb-4">Order Details</h3>
             <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {report.orders.map(order => (
                        <TableRow key={order._id}>
                            <TableCell className="font-medium">#{order._id.slice(-6)}</TableCell>
                            <TableCell>{format(new Date(order.createdAt), 'PPP')}</TableCell>
                            <TableCell>${order.totalAmount.toFixed(2)}</TableCell>
                            <TableCell><StatusBadge status={order.status} /></TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
             {report.orders.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                    <p>No orders found for the selected date range.</p>
                </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
