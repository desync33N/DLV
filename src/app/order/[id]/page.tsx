
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Loader2, CheckCircle, Package, Calendar, Phone, Home, CreditCard, Download, Printer } from 'lucide-react';

import Header from '@/components/header';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { getOrderById, type Order } from '@/services/order-service';


export default function OrderConfirmationPage() {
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
            const result = await getOrderById(id);
            if (result.success && result.data) {
                setOrder(result.data);
            } else {
                setError(result.error || 'Could not find the specified order.');
            }
            setLoading(false);
        }

        fetchOrder();
    }, [id]);

    if (loading) {
        return (
            <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow flex items-center justify-center">
                    <Loader2 className="h-12 w-12 animate-spin" />
                </main>
                <Footer />
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow flex items-center justify-center text-center">
                    <div>
                        <h1 className="text-3xl font-bold text-destructive">Order Not Found</h1>
                        <p className="mt-4 text-muted-foreground">{error || "We couldn't retrieve your order details."}</p>
                        <Button asChild className="mt-6">
                            <Link href="/profile?tab=orders">View Your Orders</Link>
                        </Button>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }
  
  const subtotal = order.products.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const discountAmount = order.discount?.amount || 0;


  return (
    <div className="flex flex-col min-h-screen bg-gray-50 print:bg-white">
        <Header className="print:hidden" />
        <main className="flex-grow container mx-auto px-4 py-12">
            <div className="max-w-2xl mx-auto">
                <div className="text-center mb-8 print:hidden">
                    <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
                    <h1 className="mt-4 font-headline text-4xl font-bold">Thank You For Your Order!</h1>
                    <p className="mt-2 text-muted-foreground">Your receipt is below. A copy has been sent to your email.</p>
                </div>

                <Card className="print:shadow-none print:border-none">
                    <CardHeader className="flex-row justify-between items-start">
                         <div>
                            <CardTitle className="text-3xl">Receipt</CardTitle>
                            <CardDescription>
                                Order #{order._id.slice(-6)}
                            </CardDescription>
                         </div>
                         <div className="text-right">
                             <p className="font-headline text-2xl font-bold">DLV</p>
                             <p className="text-sm text-muted-foreground">wear your legacy</p>
                         </div>
                    </CardHeader>
                    <CardContent>
                        <Separator className="mb-6" />
                        
                         <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground mb-6">
                            <div>
                                <p className="font-semibold text-foreground">Billed To:</p>
                                <p>{order.user?.name}</p>
                                <p>{order.user?.email}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-foreground">Date Issued:</p>
                                <p>{new Date(order.createdAt).toLocaleDateString()}</p>
                            </div>
                        </div>

                        <h3 className="font-semibold mb-4 text-lg">Order Summary</h3>
                        <div className="space-y-4 mb-6">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-2/3">Item</TableHead>
                                        <TableHead className="text-center">Qty</TableHead>
                                        <TableHead className="text-right">Price</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {order.products.map(item => (
                                        <TableRow key={item.productId}>
                                            <TableCell className="font-medium">{item.name}</TableCell>
                                            <TableCell className="text-center">{item.quantity}</TableCell>
                                            <TableCell className="text-right">${(item.price * item.quantity).toFixed(2)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        
                         <Separator className="my-6" />
                        
                        <div className="w-full sm:w-1/2 ml-auto space-y-2 text-sm">
                             <div className="flex justify-between">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span>${subtotal.toFixed(2)}</span>
                            </div>
                             {discountAmount > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Discount ({order.discount?.code})</span>
                                    <span>-${discountAmount.toFixed(2)}</span>
                                </div>
                             )}
                              <div className="flex justify-between font-bold text-lg border-t pt-2 mt-2">
                                <span>Total Paid</span>
                                <span>${order.totalAmount.toFixed(2)}</span>
                            </div>
                        </div>


                        <Separator className="my-6" />
                        
                        <div className="grid md:grid-cols-2 gap-6 mb-6 text-sm">
                            <div>
                                <h3 className="font-semibold mb-2 text-base flex items-center gap-2"><Home className="h-5 w-5"/>Shipping Address</h3>
                                <div className="text-muted-foreground">
                                    <p>{order.shippingAddress.street}</p>
                                    <p>{order.shippingAddress.upazila}, {order.shippingAddress.city}</p>
                                    <p>{order.shippingAddress.zipCode}, {order.shippingAddress.country}</p>
                                </div>
                            </div>
                            <div>
                                <h3 className="font-semibold mb-2 text-base flex items-center gap-2"><CreditCard className="h-5 w-5"/>Payment Method</h3>
                                 <div className="text-muted-foreground">
                                    <p>{order.paymentMethod}</p>
                                 </div>
                            </div>
                        </div>

                    </CardContent>
                </Card>
                 <div className="mt-8 flex justify-center gap-4 print:hidden">
                    <Button onClick={() => window.print()}>
                        <Download className="mr-2 h-4 w-4" /> Download as PDF
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href="/products">Continue Shopping</Link>
                    </Button>
                 </div>
            </div>
        </main>
        <Footer className="print:hidden" />
    </div>
  );
}


// Re-usable table components for the receipt
import { cn } from "@/lib/utils";
import * as React from "react"

const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
    ({ className, ...props }, ref) => (<table ref={ref} className={cn("w-full caption-bottom text-sm", className)} {...props} />)
);
Table.displayName = "Table"

const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
    ({ className, ...props }, ref) => (<thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props} />)
);
TableHeader.displayName = "TableHeader"

const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
    ({ className, ...props }, ref) => (<tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />)
);
TableBody.displayName = "TableBody"

const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
    ({ className, ...props }, ref) => (<tr ref={ref} className={cn("border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted", className)} {...props} />)
);
TableRow.displayName = "TableRow"

const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
    ({ className, ...props }, ref) => (<th ref={ref} className={cn("h-10 px-2 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0", className)} {...props} />)
);
TableHead.displayName = "TableHead"

const TableCell = React.forwardRef<HTMLTableCellElement, React.TdHTMLAttributes<HTMLTableCellElement>>(
    ({ className, ...props }, ref) => (<td ref={ref} className={cn("p-2 align-middle [&:has([role=checkbox])]:pr-0", className)} {...props} />)
);
TableCell.displayName = "TableCell"
