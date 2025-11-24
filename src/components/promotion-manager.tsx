

'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { Loader2, PlusCircle, Edit, Trash2, Megaphone, Calendar as CalendarIcon, CheckCircle, XCircle } from 'lucide-react';
import Image from 'next/image';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { getPromotions, type Promotion } from '@/services/promotion-service';
import { createPromotionAction, updatePromotionAction, deletePromotionAction } from '@/app/actions';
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
import { DateRange } from 'react-day-picker';

const promotionFormSchema = z.object({
  _id: z.string().optional(),
  title: z.string().min(3, 'Title must be at least 3 characters.'),
  imageUrl: z.string().url('Please enter a valid image URL.'),
  linkUrl: z.string().url('Please enter a valid link URL.'),
  dateRange: z.object({
    from: z.date({ required_error: 'A start date is required.'}),
    to: z.date({ required_error: 'An end date is required.'}),
  }),
  isActive: z.boolean(),
});

type PromotionFormValues = z.infer<typeof promotionFormSchema>;

function PromotionForm({ promotion, onFormSubmit }: { promotion?: Promotion; onFormSubmit: () => void; }) {
    const form = useForm<PromotionFormValues>({
        resolver: zodResolver(promotionFormSchema),
        defaultValues: promotion ? {
            ...promotion,
            dateRange: {
                from: new Date(promotion.startDate),
                to: new Date(promotion.endDate),
            }
        } : {
            title: '',
            imageUrl: '',
            linkUrl: '',
            dateRange: {
                from: new Date(),
                to: new Date(new Date().setDate(new Date().getDate() + 7)),
            },
            isActive: true,
        },
    });

    const { toast } = useToast();
    const imageUrlValue = form.watch('imageUrl');

    const handleSubmit = async (values: PromotionFormValues) => {
         const dataToSubmit = {
             ...values,
             startDate: values.dateRange.from,
             endDate: values.dateRange.to,
         }
         // @ts-ignore
         const action = dataToSubmit._id ? updatePromotionAction : createPromotionAction;
         // @ts-ignore
         const result = await action(dataToSubmit);

        if (result.success) {
            toast({ title: `Promotion ${dataToSubmit._id ? 'updated' : 'created'} successfully!` });
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} placeholder="e.g. Summer Sale" /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="imageUrl" render={({ field }) => (
                    <FormItem><FormLabel>Image URL</FormLabel><FormControl><Input {...field} placeholder="https://example.com/banner.jpg" /></FormControl><FormMessage /></FormItem>
                )} />

                {imageUrlValue && (
                     <div className="relative aspect-video w-full overflow-hidden rounded-md border">
                        <Image src={imageUrlValue} alt="Image Preview" fill className="object-cover" />
                    </div>
                )}

                 <FormField control={form.control} name="linkUrl" render={({ field }) => (
                    <FormItem><FormLabel>Link URL</FormLabel><FormControl><Input {...field} placeholder="https://example.com/sale-page" /></FormControl><FormMessage /></FormItem>
                )} />

                <FormField
                    control={form.control}
                    name="dateRange"
                    render={({ field }) => (
                        <FormItem className="flex flex-col">
                        <FormLabel>Promotion Duration</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="date"
                                variant={"outline"}
                                className={cn(
                                "w-full justify-start text-left font-normal",
                                !field.value.from && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value?.from ? (
                                field.value.to ? (
                                    <>{format(field.value.from, "LLL dd, y")} - {format(field.value.to, "LLL dd, y")}</>
                                ) : (
                                    format(field.value.from, "LLL dd, y")
                                )
                                ) : (
                                <span>Pick a date range</span>
                                )}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                initialFocus
                                mode="range"
                                defaultMonth={field.value?.from}
                                selected={field.value}
                                onSelect={field.onChange}
                                numberOfMonths={2}
                            />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                
                <FormField control={form.control} name="isActive" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                            <FormLabel>Active</FormLabel>
                             <FormDescription>Toggle to show or hide this banner on the site.</FormDescription>
                        </div>
                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                )} />
                <DialogFooter>
                    <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Promotion
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}

export default function PromotionManager() {
    const [promotions, setPromotions] = useState<Promotion[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingPromotion, setEditingPromotion] = useState<Promotion | undefined>(undefined);
    const { toast } = useToast();

    const fetchPromotions = async () => {
        setLoading(true);
        const fetchedPromotions = await getPromotions();
        setPromotions(fetchedPromotions);
        setLoading(false);
    };

    useEffect(() => {
        fetchPromotions();
    }, []);

    const handleFormSubmit = () => {
        setIsFormOpen(false);
        setEditingPromotion(undefined);
        fetchPromotions();
    };

    const handleEdit = (promotion: Promotion) => {
        setEditingPromotion(promotion);
        setIsFormOpen(true);
    };

    const handleDelete = async (promotionId: string) => {
        const result = await deletePromotionAction(promotionId);
        if (result.success) {
            toast({ title: 'Promotion deleted successfully' });
            fetchPromotions();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    if (loading) {
        return (
             <Card>
                <CardHeader><CardTitle>Promotional Banners</CardTitle></CardHeader>
                <CardContent className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Promotional Banners</CardTitle>
                <CardDescription>Create and manage promotional banners for your store's homepage.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {promotions.length > 0 ? promotions.map((promo) => {
                        const now = new Date();
                        const startDate = new Date(promo.startDate);
                        const endDate = new Date(promo.endDate);
                        const isCurrentlyActive = promo.isActive && now >= startDate && now <= endDate;

                        return (
                        <Card key={promo._id} className="flex flex-col sm:flex-row items-start p-4 gap-4">
                            <Image src={promo.imageUrl} alt={promo.title} width={160} height={90} className="rounded-md object-cover w-40 h-auto aspect-video border" />
                            <div className="flex-grow">
                                <div className="flex items-center gap-2">
                                     <p className="font-semibold text-primary">{promo.title}</p>
                                      {isCurrentlyActive ? (
                                        <span className="flex items-center text-xs text-green-600"><CheckCircle className="h-3 w-3 mr-1"/> Live</span>
                                     ) : (
                                        <span className="flex items-center text-xs text-red-600"><XCircle className="h-3 w-3 mr-1"/> Inactive</span>
                                     )}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    <p>Displays from {format(startDate, 'PPP')} to {format(endDate, 'PPP')}</p>
                                    <p>Link: <a href={promo.linkUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">{promo.linkUrl}</a></p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0 self-start">
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(promo)}><Edit className="h-4 w-4" /></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete the promotion "{promo.title}". This action cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(promo._id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </Card>
                    )}) : (
                         <div className="text-center text-muted-foreground py-8">
                            <Megaphone className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4">No promotional banners have been created yet.</p>
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter>
                 <Dialog open={isFormOpen} onOpenChange={(open) => {
                    if(!open) setEditingPromotion(undefined);
                    setIsFormOpen(open);
                 }}>
                    <DialogTrigger asChild>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" /> Create Promotion
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingPromotion ? 'Edit Promotion' : 'Create New Promotion'}</DialogTitle>
                        </DialogHeader>
                        <PromotionForm promotion={editingPromotion} onFormSubmit={handleFormSubmit} />
                    </DialogContent>
                </Dialog>
            </CardFooter>
        </Card>
    );
}
