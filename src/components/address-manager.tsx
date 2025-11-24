
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, PlusCircle, MapPin, Home, Trash2, Edit, Star } from 'lucide-react';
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
  DialogClose
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import {
    getAddressesAction,
    addAddressAction,
    updateAddressAction,
    deleteAddressAction,
    setDefaultAddressAction,
} from '@/app/actions';
import type { Address as AddressType } from '@/services/user-service';

export const addressSchema = z.object({
    _id: z.string().optional(),
    street: z.string().min(3, 'Street address is required.'),
    upazila: z.string().min(2, 'Upazila/Thana is required.'),
    city: z.string().min(2, 'City/District is required.'),
    zipCode: z.string().min(4, 'Postal code must be at least 4 digits.').max(5, 'Postal code cannot be more than 5 digits.'),
    country: z.string().min(2, 'Country is required.'),
    isDefault: z.boolean().optional(),
});
export type Address = z.infer<typeof addressSchema>;


function AddressForm({ address, onFormSubmit, onCancel }: { address?: Address; onFormSubmit: () => void; onCancel: () => void; }) {
    const form = useForm<z.infer<typeof addressSchema>>({
        resolver: zodResolver(addressSchema),
        defaultValues: address ? { ...address } : {
            street: '',
            upazila: '',
            city: '',
            zipCode: '',
            country: 'Bangladesh',
            isDefault: false
        },
    });

    const { toast } = useToast();

    const handleSubmit = async (values: z.infer<typeof addressSchema>) => {
        const action = values._id ? updateAddressAction : addAddressAction;
        const result = await action(values as any);

        if (result.success) {
            toast({ title: `Address ${values._id ? 'updated' : 'added'} successfully!` });
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField control={form.control} name="street" render={({ field }) => (
                    <FormItem><FormLabel>Street Address / Village</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="upazila" render={({ field }) => (
                        <FormItem><FormLabel>Upazila / Thana</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="city" render={({ field }) => (
                        <FormItem><FormLabel>City / District</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                     <FormField control={form.control} name="zipCode" render={({ field }) => (
                        <FormItem><FormLabel>Postal Code</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="country" render={({ field }) => (
                        <FormItem><FormLabel>Country</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="isDefault" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                            <FormLabel>Set as default</FormLabel>
                            <FormMessage />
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
                        Save Address
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}

export default function AddressManager() {
    const [addresses, setAddresses] = useState<AddressType[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingAddress, setEditingAddress] = useState<Address | undefined>(undefined);
    const { toast } = useToast();

    const fetchAddresses = async () => {
        setLoading(true);
        const fetchedAddresses = await getAddressesAction();
        setAddresses(fetchedAddresses);
        setLoading(false);
    };

    useEffect(() => {
        fetchAddresses();
    }, []);

    const handleFormSubmit = () => {
        setIsFormOpen(false);
        setEditingAddress(undefined);
        fetchAddresses();
    };

    const handleEdit = (address: Address) => {
        setEditingAddress(address);
        setIsFormOpen(true);
    };

    const handleDelete = async (addressId: string) => {
        const result = await deleteAddressAction(addressId);
        if (result.success) {
            toast({ title: 'Address deleted successfully' });
            fetchAddresses();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    const handleSetDefault = async (addressId: string) => {
        const result = await setDefaultAddressAction(addressId);
        if (result.success) {
            toast({ title: 'Default address updated' });
            fetchAddresses();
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
                <CardTitle>Address Book</CardTitle>
                <CardDescription>Manage your saved addresses for shipping and billing.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {addresses.map((address) => (
                        <Card key={address._id} className="flex flex-col sm:flex-row items-start p-4 gap-4">
                            <div className="flex-grow">
                                <div className="flex items-center gap-2 font-semibold">
                                    <Home className="h-5 w-5" />
                                    <span>{address.isDefault ? 'Default Address' : 'Address'}</span>
                                    {address.isDefault && <Star className="h-4 w-4 text-yellow-400 fill-yellow-400"/>}
                                </div>
                                <p className="text-muted-foreground mt-2">
                                    {address.street}, {address.upazila}, {address.city}, {address.zipCode}, {address.country}
                                </p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                {!address.isDefault && <Button variant="outline" size="sm" onClick={() => handleSetDefault(address._id!)}>Set as default</Button>}
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(address as Address)}><Edit className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(address._id!)}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                        </Card>
                    ))}
                    {addresses.length === 0 && (
                        <div className="text-center text-muted-foreground py-8">
                            <MapPin className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4">You have no saved addresses.</p>
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter>
                 <Dialog open={isFormOpen} onOpenChange={(open) => {
                    if(!open) setEditingAddress(undefined);
                    setIsFormOpen(open);
                 }}>
                    <DialogTrigger asChild>
                        <Button onClick={() => setIsFormOpen(true)}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add New Address
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingAddress ? 'Edit Address' : 'Add New Address'}</DialogTitle>
                        </DialogHeader>
                        <AddressForm 
                            address={editingAddress} 
                            onFormSubmit={handleFormSubmit}
                            onCancel={() => setIsFormOpen(false)}
                        />
                    </DialogContent>
                </Dialog>
            </CardFooter>
        </Card>
    );
}