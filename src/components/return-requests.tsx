
'use client';

import { useState, useEffect } from 'react';
import { 
    getReturnRequestsAction, 
    approveReturnAction, 
    denyReturnAction, 
    Order 
} from '@/app/actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Package, User, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';

export default function ReturnRequests() {
  const [requests, setRequests] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchRequests = async () => {
      setLoading(true);
      const fetchedRequests = await getReturnRequestsAction();
      setRequests(fetchedRequests);
      setLoading(false);
    };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleApprove = async (orderId: string) => {
    setUpdatingId(orderId);
    const result = await approveReturnAction(orderId);
    if(result.success) {
        toast({ title: 'Return Approved', description: `Order #${orderId.slice(-6)} has been marked as returned.`});
        fetchRequests();
    } else {
        toast({ variant: 'destructive', title: 'Approval Failed', description: result.error });
    }
    setUpdatingId(null);
  };
  
  const handleDeny = async (orderId: string) => {
    setUpdatingId(orderId);
    const result = await denyReturnAction(orderId);
     if(result.success) {
        toast({ title: 'Return Denied', description: `Order #${orderId.slice(-6)} return request has been denied.`});
        fetchRequests();
    } else {
        toast({ variant: 'destructive', title: 'Denial Failed', description: result.error });
    }
    setUpdatingId(null);
  };


  if (loading) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Return Requests</CardTitle>
                <CardDescription>Review and process pending return requests.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center items-center p-8">
                <Loader2 className="h-8 w-8 animate-spin" />
            </CardContent>
        </Card>
    )
  }

  if (requests.length === 0) {
    return (
       <Card>
        <CardHeader>
            <CardTitle>Return Requests</CardTitle>
            <CardDescription>Review and process pending return requests.</CardDescription>
        </CardHeader>
        <CardContent className="py-8 text-center text-muted-foreground">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4">No pending return requests.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
        <CardHeader>
            <CardTitle>Return Requests</CardTitle>
            <CardDescription>Review and process {requests.length} pending return request(s).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
        {requests.map((order) => (
            <Card key={order._id} className="bg-secondary/50">
                <CardHeader>
                    <CardTitle className="text-lg">Order #{order._id.slice(-6)}</CardTitle>
                     <CardDescription asChild>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm mt-1">
                            <span className="flex items-center gap-1"><User className="h-4 w-4"/>User ID: {order.userId.slice(-6)}</span>
                            <span className="flex items-center gap-1"><Calendar className="h-4 w-4"/>Placed: {new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className='space-y-4'>
                        <div>
                            <p className="font-semibold">Items:</p>
                            <ul className="list-disc list-inside text-muted-foreground">
                                {order.products.map(p => <li key={p.productId}>{p.name} (Qty: {p.quantity})</li>)}
                            </ul>
                        </div>
                        <Separator />
                         <div>
                            <p className="font-semibold">Reason for Return:</p>
                            <p className="text-muted-foreground italic">"{order.returnReason}"</p>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="justify-end gap-2">
                    <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleDeny(order._id)}
                        disabled={updatingId === order._id}
                    >
                        {updatingId === order._id ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <XCircle className="mr-2 h-4 w-4" />}
                        Deny
                    </Button>
                     <Button 
                        size="sm" 
                        onClick={() => handleApprove(order._id)}
                        disabled={updatingId === order._id}
                    >
                         {updatingId === order._id ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <CheckCircle className="mr-2 h-4 w-4" />}
                        Approve
                    </Button>
                </CardFooter>
            </Card>
        ))}
        </CardContent>
    </Card>
  );
}
