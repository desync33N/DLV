

'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Loader2, ArrowLeft, User, Calendar, DollarSign, Home, CreditCard, ChevronDown, CheckCircle, Truck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import type { Order, OrderStatus } from '@/services/order-service';
import type { User as UserType } from '@/services/user-service';
import { getManagerOrderByIdAction, updateOrderStatusAction, getDeliveryStaffAction, assignDeliveryStaffAction } from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ALL_ORDER_STATUSES: OrderStatus[] = ['Pending', 'Shipped', 'Delivered', 'Cancelled', 'Return Requested', 'Returned', 'Return Denied'];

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
    return <Badge className={cn('capitalize text-base', statusClasses[status])}>{status}</Badge>;
}

function StatusUpdater({ order, onUpdate }: { order: Order, onUpdate: (newStatus: OrderStatus) => void }) {
    const [isUpdating, setIsUpdating] = useState(false);
    const { toast } = useToast();

    const handleStatusUpdate = async (newStatus: OrderStatus) => {
        if (newStatus === order.status) return;

        setIsUpdating(true);
        const result = await updateOrderStatusAction(order._id, newStatus);
        if (result.success) {
            toast({ 
                title: 'Order Status Updated', 
                description: `Order #${order._id.slice(-6)} is now "${newStatus}".`,
                className: 'bg-green-100 border-green-300 text-green-800',
                duration: 3000,
            });
            onUpdate(newStatus);
        } else {
            toast({ variant: 'destructive', title: 'Update Failed', description: result.error });
        }
        setIsUpdating(false);
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-48 justify-between text-base py-6" disabled={isUpdating}>
                    {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Change Status</span>}
                    <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {ALL_ORDER_STATUSES.map(status => (
                    <DropdownMenuItem 
                        key={status} 
                        onSelect={() => handleStatusUpdate(status)} 
                        disabled={status === order.status}
                        className="text-base"
                    >
                        {status}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function DeliveryAssigner({ order, onAssigned }: { order: Order, onAssigned: (staff: { id: string, name: string }) => void }) {
    const [staff, setStaff] = useState<UserType[]>([]);
    const [isAssigning, setIsAssigning] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        async function fetchStaff() {
            const result = await getDeliveryStaffAction();
            setStaff(result as UserType[]);
        }
        fetchStaff();
    }, []);

    const handleAssign = async (staffId: string) => {
        setIsAssigning(true);
        const result = await assignDeliveryStaffAction(order._id, staffId);
        if (result.success && result.data) {
            toast({ title: 'Delivery Assigned', description: `Order assigned to ${result.data.name}.` });
            onAssigned({ id: result.data._id, name: result.data.name });
        } else {
            toast({ variant: 'destructive', title: 'Assignment Failed', description: result.error });
        }
        setIsAssigning(false);
    };
    
    if (order.deliveryStaffId) {
        return (
             <div className="text-sm text-muted-foreground">
                <p className="font-semibold text-foreground">Assigned To:</p>
                <p>{order.deliveryStaffName}</p>
             </div>
        )
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full justify-between" disabled={isAssigning}>
                    {isAssigning ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Assign Delivery'}
                    <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {staff.length > 0 ? staff.map(s => (
                    <DropdownMenuItem key={s._id} onSelect={() => handleAssign(s._id)}>
                        {s.name}
                    </DropdownMenuItem>
                )) : <DropdownMenuItem disabled>No delivery staff found</DropdownMenuItem>}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export default function ManagerOrderDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        async function fetchOrder() {
            setLoading(true);
            const result = await getManagerOrderByIdAction(id);
            if (result.success && result.data) {
                setOrder(result.data);
            } else {
                setError(result.error || 'Could not find the specified order.');
            }
            setLoading(false);
        }

        fetchOrder();
    }, [id]);
    
    const handleStatusUpdated = (newStatus: OrderStatus) => {
        if (order) {
            setOrder({ ...order, status: newStatus });
        }
    };
    
    const handleDeliveryAssigned = (staff: { id: string, name: string }) => {
        if (order) {
            setOrder({ ...order, deliveryStaffId: staff.id, deliveryStaffName: staff.name });
        }
    };


    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <Loader2 className="h-12 w-12 animate-spin" />
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="text-center">
                <h1 className="text-2xl font-bold text-destructive">Order Not Found</h1>
                <p className="mt-4 text-muted-foreground">{error || "We couldn't retrieve the order details."}</p>
                <Button asChild className="mt-6" variant="outline">
                     <Link href="/admin/orders"><ArrowLeft className="mr-2 h-4 w-4" />Back to Orders</Link>
                </Button>
            </div>
        );
    }

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
            <Button asChild variant="outline">
                <Link href="/admin/orders"><ArrowLeft className="mr-2 h-4 w-4" />Back to All Orders</Link>
            </Button>
        </div>
        <Card>
            <CardHeader className="flex-row justify-between items-start">
                 <div>
                    <CardTitle className="text-2xl">Order #{order._id.slice(-6)}</CardTitle>
                    <CardDescription>
                        Placed on {new Date(order.createdAt).toLocaleDateString()}
                    </CardDescription>
                 </div>
                 <StatusBadge status={order.status} />
            </CardHeader>
            <CardContent>
                <div className="grid md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 space-y-6">
                        <Card>
                            <CardHeader><CardTitle className="text-lg">Order Items</CardTitle></CardHeader>
                            <CardContent>
                                {order.products.map(item => (
                                    <div key={item.productId.toString()} className="flex items-center gap-4 py-2">
                                        <Image src={item.imageUrl} alt={item.name} width={64} height={64} className="rounded-md object-cover" />
                                        <div className="flex-grow">
                                            <p className="font-semibold">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                                        </div>
                                        <p className="font-medium">${(item.price * item.quantity).toFixed(2)}</p>
                                    </div>
                                ))}
                                <Separator className="my-4" />
                                <div className="text-right font-bold text-lg">
                                    Total: ${order.totalAmount.toFixed(2)}
                                </div>
                            </CardContent>
                        </Card>
                         {order.returnReason && (
                            <Card className="border-orange-300">
                                <CardHeader>
                                    <CardTitle className="text-lg text-orange-800">Return Request Reason</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="italic text-muted-foreground">"{order.returnReason}"</p>
                                </CardContent>
                            </Card>
                         )}
                    </div>
                    <div className="md:col-span-1 space-y-6">
                        <Card>
                             <CardHeader><CardTitle className="text-lg">Customer</CardTitle></CardHeader>
                             <CardContent className="space-y-1 text-sm">
                                <p className="flex items-center gap-2"><User className="h-4 w-4" /> {order.user?.name}</p>
                                <p className="text-muted-foreground">{order.user?.email}</p>
                             </CardContent>
                        </Card>
                        <Card>
                             <CardHeader><CardTitle className="text-lg">Shipping Address</CardTitle></CardHeader>
                             <CardContent className="text-sm text-muted-foreground">
                                <p>{order.shippingAddress.street}</p>
                                <p>{order.shippingAddress.upazila}, {order.shippingAddress.city}</p>
                                <p>{order.shippingAddress.zipCode}, {order.shippingAddress.country}</p>
                             </CardContent>
                        </Card>
                         <Card>
                             <CardHeader><CardTitle className="text-lg">Payment</CardTitle></CardHeader>
                             <CardContent className="text-sm text-muted-foreground">
                                <p className="flex items-center gap-2"><CreditCard className="h-4 w-4"/>{order.paymentMethod}</p>
                             </CardContent>
                        </Card>
                        <Card>
                             <CardHeader><CardTitle className="text-lg">Update Status</CardTitle></CardHeader>
                             <CardContent>
                                <StatusUpdater order={order} onUpdate={handleStatusUpdated} />
                             </CardContent>
                        </Card>
                        <Card>
                             <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Truck className="h-5 w-5"/>Delivery</CardTitle></CardHeader>
                             <CardContent>
                                <DeliveryAssigner order={order} onAssigned={handleDeliveryAssigned} />
                             </CardContent>
                        </Card>
                    </div>
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
