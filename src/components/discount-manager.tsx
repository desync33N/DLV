

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { Loader2, PlusCircle, Edit, Trash2, Ticket, Calendar as CalendarIcon, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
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
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { getDiscounts, type Discount } from '@/services/discount-service';
import { getCategories, type Category } from '@/services/category-service';
import { createDiscountAction, updateDiscountAction, deleteDiscountAction } from '@/app/actions';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';

const discountFormSchema = z.object({
  _id: z.string().optional(),
  code: z.string().min(3, 'Code must be at least 3 characters.').max(20).toUpperCase(),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.coerce.number().min(0.01, 'Discount value must be positive.'),
  expiresAt: z.date(),
  isActive: z.boolean(),
  category: z.string().optional(),
  subcategory: z.string().optional(),
}).refine(data => {
    if (data.discountType === 'percentage') {
        return data.discountValue <= 100;
    }
    return true;
}, {
    message: 'Percentage discount cannot exceed 100%.',
    path: ['discountValue'],
});

type DiscountFormValues = z.infer<typeof discountFormSchema>;

function DiscountForm({ discount, onFormSubmit }: { discount?: Discount; onFormSubmit: () => void; }) {
    const [categories, setCategories] = useState<Category[]>([]);
    
    const form = useForm<DiscountFormValues>({
        resolver: zodResolver(discountFormSchema),
        defaultValues: discount ? {
            ...discount,
            expiresAt: new Date(discount.expiresAt),
        } : {
            code: '',
            discountType: 'percentage',
            discountValue: 10,
            expiresAt: new Date(new Date().setDate(new Date().getDate() + 30)), // Default to 30 days from now
            isActive: true,
            category: '',
            subcategory: '',
        },
    });

    const { toast } = useToast();
    const selectedCategoryName = form.watch('category');
    const discountType = form.watch('discountType');

    const selectedCategory = useMemo(() => {
        return categories.find(c => c.name === selectedCategoryName);
    }, [categories, selectedCategoryName]);


    useEffect(() => {
        async function fetchCategories() {
            const fetched = await getCategories();
            setCategories(fetched);
        }
        fetchCategories();
    }, []);

    useEffect(() => {
        if (!selectedCategory) {
            form.setValue('subcategory', '');
        }
    }, [selectedCategory, form]);


    const handleSubmit = async (values: DiscountFormValues) => {
         const dataToSubmit = {
            ...values,
            category: values.category === 'all' ? '' : values.category,
            subcategory: values.subcategory === 'all' ? '' : values.subcategory,
         }
         const action = dataToSubmit._id ? updateDiscountAction : createDiscountAction;
         // @ts-ignore
         const result = await action(dataToSubmit);

        if (result.success) {
            toast({ title: `Discount ${dataToSubmit._id ? 'updated' : 'created'} successfully!` });
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField control={form.control} name="code" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Discount Code</FormLabel>
                        <FormControl><Input {...field} onChange={e => field.onChange(e.target.value.toUpperCase())} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField
                    control={form.control}
                    name="discountType"
                    render={({ field }) => (
                        <FormItem className="space-y-3">
                        <FormLabel>Discount Type</FormLabel>
                        <FormControl>
                            <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex space-x-4"
                            >
                            <FormItem className="flex items-center space-x-2">
                                <FormControl><RadioGroupItem value="percentage" id="percentage" /></FormControl>
                                <FormLabel htmlFor="percentage" className="font-normal">Percentage</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2">
                                <FormControl><RadioGroupItem value="fixed" id="fixed" /></FormControl>
                                <FormLabel htmlFor="fixed" className="font-normal">Fixed Amount</FormLabel>
                            </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField control={form.control} name="discountValue" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Discount Value ({discountType === 'percentage' ? '%' : '$'})</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="category" render={({ field }) => (
                        <FormItem><FormLabel>Apply to Category</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    <SelectItem value="all">All Categories</SelectItem>
                                    {categories.map(cat => <SelectItem key={cat._id} value={cat.name}>{cat.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        <FormMessage /></FormItem>
                    )} />
                    {selectedCategory && selectedCategory.subcategories.length > 0 && (
                        <FormField control={form.control} name="subcategory" render={({ field }) => (
                            <FormItem><FormLabel>Apply to Sub-category</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Select a sub-category" /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        <SelectItem value="all">All Sub-categories</SelectItem>
                                        {selectedCategory.subcategories.map(sub => <SelectItem key={sub.name} value={sub.name}>{sub.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            <FormMessage /></FormItem>
                        )} />
                    )}
                </div>
                <FormField control={form.control} name="expiresAt" render={({ field }) => (
                    <FormItem className="flex flex-col">
                        <FormLabel>Expiration Date</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                                <FormControl>
                                    <Button variant="outline" className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="isActive" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                            <FormLabel>Active</FormLabel>
                        </div>
                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                )} />
                <DialogFooter>
                    <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Discount
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}


export default function DiscountManager() {
    const [discounts, setDiscounts] = useState<Discount[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingDiscount, setEditingDiscount] = useState<Discount | undefined>(undefined);
    const { toast } = useToast();

    const fetchDiscounts = async () => {
        setLoading(true);
        const fetchedDiscounts = await getDiscounts();
        setDiscounts(fetchedDiscounts);
        setLoading(false);
    };

    useEffect(() => {
        fetchDiscounts();
    }, []);

    const handleFormSubmit = () => {
        setIsFormOpen(false);
        setEditingDiscount(undefined);
        fetchDiscounts();
    };

    const handleEdit = (discount: Discount) => {
        setEditingDiscount(discount);
        setIsFormOpen(true);
    };

    const handleDelete = async (discountId: string) => {
        const result = await deleteDiscountAction(discountId);
        if (result.success) {
            toast({ title: 'Discount deleted successfully' });
            fetchDiscounts();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    if (loading) {
        return (
             <Card>
                <CardHeader><CardTitle>Discount Management</CardTitle></CardHeader>
                <CardContent className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Discount Management</CardTitle>
                <CardDescription>Create and manage discount codes for your store.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {discounts.length > 0 ? discounts.map((discount) => {
                        const discountDisplay = discount.discountType === 'percentage' 
                            ? `${discount.discountValue}% off`
                            : `$${(discount.discountValue || 0).toFixed(2)} off`;
                        
                        return (
                        <Card key={discount._id} className="flex flex-col sm:flex-row items-start p-4 gap-4">
                            <div className="flex-grow">
                                <div className="flex items-center gap-2">
                                     <p className="font-semibold text-primary">{discount.code}</p>
                                     {discount.isActive && new Date(discount.expiresAt) > new Date() ? (
                                        <span className="flex items-center text-xs text-green-600"><CheckCircle className="h-3 w-3 mr-1"/> Active</span>
                                     ) : (
                                        <span className="flex items-center text-xs text-red-600"><XCircle className="h-3 w-3 mr-1"/> Inactive/Expired</span>
                                     )}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    <p>{discountDisplay} {discount.category ? `on ${discount.subcategory || discount.category}` : 'on all orders'}</p>
                                    <p>Expires on {format(new Date(discount.expiresAt), 'PPP')}</p>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">Used {discount.timesUsed} time(s)</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0 self-start">
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(discount)}><Edit className="h-4 w-4" /></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete the discount code "{discount.code}". This action cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(discount._id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </Card>
                    )}) : (
                         <div className="text-center text-muted-foreground py-8">
                            <Ticket className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4">No discounts have been created yet.</p>
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter>
                 <Dialog open={isFormOpen} onOpenChange={(open) => {
                    if(!open) setEditingDiscount(undefined);
                    setIsFormOpen(open);
                 }}>
                    <DialogTrigger asChild>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" /> Create Discount
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingDiscount ? 'Edit Discount' : 'Create New Discount'}</DialogTitle>
                        </DialogHeader>
                        <DiscountForm discount={editingDiscount} onFormSubmit={handleFormSubmit} />
                    </DialogContent>
                </Dialog>
            </CardFooter>
        </Card>
    );
}

    
