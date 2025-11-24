
'use client';

import { useState, useEffect } from 'react';
import { getOrdersForDeliveryStaffAction, updateOrderStatusAction, Order, OrderStatus } from '@/app/actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Package, User, Home, MapPin, Phone, CheckCircle, ChevronDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function StatusBadge({ status }: { status: Order['status'] }) {
    const statusClasses = {
        'Pending': 'bg-yellow-100 text-yellow-800 border-yellow-300',
        'Shipped': 'bg-blue-100 text-blue-800 border-blue-300',
        'Delivered': 'bg-green-100 text-green-800 border-green-300',
        'Cancelled': 'bg-gray-100 text-gray-800 border-gray-300',
        'Return Requested': 'bg-orange-100 text-orange-800 border-orange-300',
        'Returned': 'bg-purple-100 text-purple-800 border-purple-300',
        'Return Denied': 'bg-red-100 text-red-800 border-red-300',
    };
    return <Badge className={cn('capitalize', statusClasses[status])}>{status}</Badge>;
}

function DeliveryStatusUpdater({ order, onUpdate }: { order: Order, onUpdate: () => void }) {
    const [isUpdating, setIsUpdating] = useState(false);
    const { toast } = useToast();
    const availableStatuses: OrderStatus[] = ['Shipped', 'Delivered'];

    const handleStatusUpdate = async (newStatus: OrderStatus) => {
        setIsUpdating(true);
        const result = await updateOrderStatusAction(order._id, newStatus);
        if (result.success) {
            toast({ title: 'Status Updated', description: `Order #${order._id.slice(-6)} marked as ${newStatus}.` });
            onUpdate();
        } else {
            toast({ variant: 'destructive', title: 'Update Failed', description: result.error });
        }
        setIsUpdating(false);
    };

    if (order.status === 'Delivered') {
        return <p className="text-sm font-semibold text-green-600 flex items-center gap-2"><CheckCircle className="h-4 w-4"/> Delivered</p>;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full justify-between" disabled={isUpdating}>
                    {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update Status'}
                    <ChevronDown className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                {availableStatuses.map(status => (
                    <DropdownMenuItem 
                        key={status} 
                        disabled={status === order.status}
                        onSelect={() => handleStatusUpdate(status)}
                    >
                        {status}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}


export default function DeliveryDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    const fetchedOrders = await getOrdersForDeliveryStaffAction();
    setOrders(fetchedOrders);
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>My Deliveries</CardTitle>
          <CardDescription>Here are the orders assigned to you.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (orders.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>My Deliveries</CardTitle>
          <CardDescription>Here are the orders assigned to you.</CardDescription>
        </CardHeader>
        <CardContent className="py-8 text-center text-muted-foreground">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4">You have no orders assigned to you at the moment.</p>
        </CardContent>
      </Card>
    );
  }
  
  const pendingOrders = orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled');
  const completedOrders = orders.filter(o => o.status === 'Delivered');

  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle>Pending Deliveries ({pendingOrders.length})</CardTitle>
                <CardDescription>These orders are waiting to be delivered.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {pendingOrders.length > 0 ? pendingOrders.map(order => (
                    <Card key={order._id} className="grid md:grid-cols-3 gap-4 p-4">
                        <div className="md:col-span-2 space-y-2">
                             <p className="font-semibold">Order #{order._id.slice(-6)}</p>
                             <div className="text-sm text-muted-foreground space-y-1">
                                <p className="flex items-center gap-2"><User className="h-4 w-4"/> {order.user?.name}</p>
                                <p className="flex items-center gap-2"><MapPin className="h-4 w-4"/> {order.shippingAddress.street}, {order.shippingAddress.city}</p>
                                <p className="flex items-center gap-2"><Phone className="h-4 w-4"/> {order.deliveryManPhoneNumber}</p>
                             </div>
                        </div>
                        <div className="flex flex-col justify-between items-end gap-2">
                             <StatusBadge status={order.status} />
                             <DeliveryStatusUpdater order={order} onUpdate={fetchOrders} />
                        </div>
                    </Card>
                )) : <p className="text-muted-foreground text-sm">No pending deliveries. Well done!</p>}
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Completed Deliveries ({completedOrders.length})</CardTitle>
                <CardDescription>These orders have been successfully delivered.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {completedOrders.length > 0 ? completedOrders.map(order => (
                     <Card key={order._id} className="flex justify-between items-center p-4">
                        <div>
                           <p className="font-semibold">Order #{order._id.slice(-6)}</p>
                           <p className="text-sm text-muted-foreground">Delivered on: {new Date(order.deliveredAt!).toLocaleDateString()}</p>
                        </div>
                        <StatusBadge status={order.status} />
                     </Card>
                )) : <p className="text-muted-foreground text-sm">No deliveries completed yet.</p>}
            </CardContent>
        </Card>
    </div>
  );
}
