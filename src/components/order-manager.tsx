
'use client';

import { useState, useEffect } from 'react';
import { 
    getAllOrdersAction,
} from '@/app/actions';
import type { Order } from '@/services/order-service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Package, User, Calendar, DollarSign, Eye } from 'lucide-react';
import { Badge } from './ui/badge';
import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from '@/lib/utils';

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


export default function OrderManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
      setLoading(true);
      const fetchedOrders = await getAllOrdersAction();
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
                <CardTitle>Order Management</CardTitle>
                <CardDescription>View and manage all customer orders.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center items-center p-8">
                <Loader2 className="h-8 w-8 animate-spin" />
            </CardContent>
        </Card>
    )
  }

  if (orders.length === 0) {
    return (
       <Card>
        <CardHeader>
            <CardTitle>Order Management</CardTitle>
            <CardDescription>View and manage all customer orders.</CardDescription>
        </CardHeader>
        <CardContent className="py-8 text-center text-muted-foreground">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4">No orders found.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
        <CardHeader>
            <CardTitle>Order Management</CardTitle>
            <CardDescription>Found {orders.length} order(s). Select an order to view its details and manage its status.</CardDescription>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {orders.map(order => (
                        <TableRow key={order._id}>
                            <TableCell className="font-medium">#{order._id.slice(-6)}</TableCell>
                            <TableCell>{order.user?.name || 'Guest'}</TableCell>
                            <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>${order.totalAmount.toFixed(2)}</TableCell>
                            <TableCell><StatusBadge status={order.status} /></TableCell>
                            <TableCell className="text-right">
                                <Button asChild variant="outline" size="sm">
                                    <Link href={`/admin/orders/${order._id}`}>
                                        <Eye className="mr-2 h-4 w-4" /> View Details
                                    </Link>
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </CardContent>
    </Card>
  );
}
