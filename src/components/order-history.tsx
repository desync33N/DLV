
'use client';

import { useState, useEffect } from 'react';
import { getOrdersAction, Order, requestReturnAction } from '@/app/actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Loader2, Package, Calendar, Phone, RefreshCw } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const returnSchema = z.object({
    reason: z.string().min(10, 'Please provide a detailed reason for the return.'),
});

function ReturnButton({ order, onReturnRequested }: { order: Order, onReturnRequested: () => void }) {
    const { toast } = useToast();
    const [isFormOpen, setIsFormOpen] = useState(false);

    const form = useForm<z.infer<typeof returnSchema>>({
        resolver: zodResolver(returnSchema),
        defaultValues: { reason: '' },
    });

    if (order.status !== 'Delivered') {
        return null;
    }

    const deliveredDate = order.deliveredAt ? new Date(order.deliveredAt) : null;
    if (!deliveredDate) return null;

    const isReturnable = new Date() < new Date(deliveredDate.getTime() + 7 * 24 * 60 * 60 * 1000);

    if (!isReturnable) {
        return <Button variant="outline" disabled>Return window closed</Button>;
    }
    
    const handleReturnSubmit = async (values: z.infer<typeof returnSchema>) => {
        const result = await requestReturnAction(order._id, values.reason);
        if (result.success) {
            toast({ title: 'Return Requested', description: 'Your return request has been submitted for review.' });
            onReturnRequested();
            setIsFormOpen(false);
            form.reset();
        } else {
            toast({ variant: 'destructive', title: 'Request Failed', description: result.error });
        }
    };


    return (
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
                <Button variant="outline">
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Request Return
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Request Return for Order #{order._id.slice(-6)}</DialogTitle>
                    <DialogDescription>
                        Please explain why you would like to return this order. This will help our team process your request.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleReturnSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="reason"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Reason for Return</FormLabel>
                                    <FormControl>
                                        <Textarea rows={4} placeholder="e.g., The item did not fit, it was damaged upon arrival, etc." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="ghost">Cancel</Button>
                            </DialogClose>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                Submit Request
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )

}

export default function OrderHistory() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
      setLoading(true);
      const fetchedOrders = await getOrdersAction();
      setOrders(fetchedOrders);
      setLoading(false);
    };


  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (orders.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4">You haven't placed any orders yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {orders.map((order) => (
        <Card key={order._id}>
          <CardHeader className="flex-row justify-between items-start">
            <div>
              <CardTitle>Order #{order._id.slice(-6)}</CardTitle>
              <CardDescription>
                Placed on {new Date(order.createdAt).toLocaleDateString()}
              </CardDescription>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold">${order.totalAmount.toFixed(2)}</p>
              <span className="text-sm capitalize px-2 py-1 rounded-full bg-secondary text-secondary-foreground">{order.status}</span>
            </div>
          </CardHeader>
          <CardContent>
            <Separator className="mb-4" />
            <div className="space-y-4 mb-4">
              {order.products.map(item => (
                <div key={item.productId} className="flex items-center gap-4">
                   <div className="relative w-16 h-16 rounded-md overflow-hidden">
                     <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
                   </div>
                  <div className="flex-grow">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-medium">${(item.price * item.quantity).toFixed(2)}</p>
                </div>
              ))}
            </div>
             <Separator className="mb-4" />
             <div className="text-sm text-muted-foreground space-y-2">
                <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4"/>
                    <span>Estimated Delivery: {new Date(order.estimatedDeliveryDate).toLocaleDateString()}</span>
                </div>
                 <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4"/>
                    <span>Delivery Contact: {order.deliveryManPhoneNumber}</span>
                </div>
             </div>
          </CardContent>
          <CardFooter className="justify-between">
             <Button asChild variant="outline">
                <Link href={`/order/${order._id}`}>View Details</Link>
            </Button>
            <ReturnButton order={order} onReturnRequested={fetchOrders} />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
