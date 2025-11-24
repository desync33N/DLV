
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, PlusCircle, CreditCard, Trash2, Edit, Star, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import {
    getPaymentMethodsAction,
    addPaymentMethodAction,
    deletePaymentMethodAction,
    setDefaultPaymentMethodAction,
    getDefaultPaymentMethodAction,
} from '@/app/actions';
import type { PaymentMethod as PaymentMethodType } from '@/services/user-service';

const paymentMethodSchema = z.object({
    _id: z.string().optional(),
    cardholderName: z.string().min(2, 'Cardholder name is required.'),
    cardNumber: z.string().regex(/^\d{16}$/, 'Please enter a valid 16-digit card number.'),
    expiryDate: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Please use MM/YY format.'),
    cvc: z.string().regex(/^\d{3,4}$/, 'Please enter a valid CVC.'),
    isDefault: z.boolean().optional(),
});

type PaymentMethodFormValues = z.infer<typeof paymentMethodSchema>;

function PaymentMethodForm({ onFormSubmit, onCancel }: { onFormSubmit: () => void; onCancel: () => void; }) {
    const form = useForm<PaymentMethodFormValues>({
        resolver: zodResolver(paymentMethodSchema),
        defaultValues: {
            cardholderName: '',
            cardNumber: '',
            expiryDate: '',
            cvc: '',
            isDefault: false
        },
    });

    const { toast } = useToast();

    const handleSubmit = async (values: PaymentMethodFormValues) => {
        const result = await addPaymentMethodAction(values);

        if (result.success) {
            toast({ title: 'Payment method added successfully!' });
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                 <FormField control={form.control} name="cardholderName" render={({ field }) => (
                    <FormItem><FormLabel>Cardholder Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="cardNumber" render={({ field }) => (
                    <FormItem><FormLabel>Card Number</FormLabel><FormControl><Input placeholder="•••• •••• •••• ••••" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="expiryDate" render={({ field }) => (
                        <FormItem><FormLabel>Expiry Date</FormLabel><FormControl><Input placeholder="MM/YY" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="cvc" render={({ field }) => (
                        <FormItem><FormLabel>CVC</FormLabel><FormControl><Input placeholder="•••" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="isDefault" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                            <FormLabel>Set as default payment method</FormLabel>
                        </div>
                        <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                    </FormItem>
                )} />
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Card
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}


export default function PaymentMethodManager() {
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethodType[]>([]);
    const [defaultMethodId, setDefaultMethodId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const { toast } = useToast();

    const fetchPaymentInfo = async () => {
        setLoading(true);
        const [fetchedMethods, fetchedDefault] = await Promise.all([
            getPaymentMethodsAction(),
            getDefaultPaymentMethodAction()
        ]);
        setPaymentMethods(fetchedMethods);
        setDefaultMethodId(fetchedDefault || 'cod');
        setLoading(false);
    };

    useEffect(() => {
        fetchPaymentInfo();
    }, []);

    const handleFormSubmit = () => {
        setIsFormOpen(false);
        fetchPaymentInfo();
    };

    const handleDelete = async (methodId: string) => {
        const result = await deletePaymentMethodAction(methodId);
        if (result.success) {
            toast({ title: 'Payment method deleted' });
            fetchPaymentInfo();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    const handleSetDefault = async (methodId: string) => {
        const result = await setDefaultPaymentMethodAction(methodId);
        if (result.success) {
            toast({ title: 'Default payment method updated' });
            fetchPaymentInfo();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    }

    if (loading) {
        return <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Payment Methods</CardTitle>
                <CardDescription>Manage your saved payment methods for faster checkout.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                     <Card className="flex flex-col sm:flex-row items-start p-4 gap-4">
                        <div className="flex-grow">
                            <div className="flex items-center gap-2 font-semibold">
                                <Truck className="h-5 w-5" />
                                <span>Cash on Delivery</span>
                                {defaultMethodId === 'cod' && <Star className="h-4 w-4 text-yellow-400 fill-yellow-400"/>}
                            </div>
                            <p className="text-muted-foreground mt-2">
                                Pay with cash when your order is delivered.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                            {defaultMethodId !== 'cod' && <Button variant="outline" size="sm" onClick={() => handleSetDefault('cod')}>Set as default</Button>}
                        </div>
                    </Card>

                    {paymentMethods.map((method) => (
                        <Card key={method._id} className="flex flex-col sm:flex-row items-start p-4 gap-4">
                            <div className="flex-grow">
                                <div className="flex items-center gap-2 font-semibold">
                                    <CreditCard className="h-5 w-5" />
                                    <span>{method.cardType} ending in {method.last4}</span>
                                    {method.isDefault && <Star className="h-4 w-4 text-yellow-400 fill-yellow-400"/>}
                                </div>
                                <p className="text-muted-foreground mt-2">
                                    Expires {method.expiryDate}
                                </p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                {!method.isDefault && <Button variant="outline" size="sm" onClick={() => handleSetDefault(method._id!)}>Set as default</Button>}
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(method._id!)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                        </Card>
                    ))}
                    {paymentMethods.length === 0 && (
                        <div className="text-center text-muted-foreground py-8 border-t mt-4">
                            <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4">You have no saved cards.</p>
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter>
                 <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add New Card
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add a New Payment Method</DialogTitle>
                            <DialogDescription>Your payment details are stored securely.</DialogDescription>
                        </DialogHeader>
                        <PaymentMethodForm 
                            onFormSubmit={handleFormSubmit}
                            onCancel={() => setIsFormOpen(false)}
                        />
                    </DialogContent>
                </Dialog>
            </CardFooter>
        </Card>
    );
}