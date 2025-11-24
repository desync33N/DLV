
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, PlusCircle, Tag, Layers, Trash2, Edit } from 'lucide-react';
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getCategories, type Category, type Subcategory } from '@/services/category-service';
import { 
    createCategoryAction, 
    addSubcategoryAction,
    updateCategoryAction,
    deleteCategoryAction,
    updateSubcategoryAction,
    deleteSubcategoryAction
} from '@/app/actions';
import { Badge } from '@/components/ui/badge';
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
} from "@/components/ui/alert-dialog"

const nameSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long.'),
});

function CategoryForm({ 
    mode, 
    category, 
    onFormSubmit 
}: { 
    mode: 'add' | 'edit', 
    category?: Category, 
    onFormSubmit: () => void 
}) {
    const [isOpen, setIsOpen] = useState(false);
    const form = useForm<z.infer<typeof nameSchema>>({
        resolver: zodResolver(nameSchema),
        defaultValues: { name: category?.name || '' },
    });
    const { toast } = useToast();

    const handleSubmit = async (values: z.infer<typeof nameSchema>) => {
        const action = mode === 'edit' && category 
            ? () => updateCategoryAction(category._id, values.name) 
            : () => createCategoryAction(values.name);

        const result = await action();
        if (result.success) {
            toast({ title: `Category ${mode === 'edit' ? 'updated' : 'created'} successfully!` });
            form.reset({ name: '' });
            setIsOpen(false);
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    return (
         <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {mode === 'add' ? (
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add New Category
                    </Button>
                ) : (
                    <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>{mode === 'edit' ? 'Edit Category' : 'Add New Category'}</DialogTitle></DialogHeader>
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Category Name</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Category
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

function SubcategoryForm({ 
    mode,
    category,
    subcategory,
    onFormSubmit,
}: { 
    mode: 'add' | 'edit',
    category: Category,
    subcategory?: Subcategory,
    onFormSubmit: () => void,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const form = useForm<z.infer<typeof nameSchema>>({
        resolver: zodResolver(nameSchema),
        defaultValues: { name: subcategory?.name || '' },
    });
    const { toast } = useToast();

    const handleSubmit = async (values: z.infer<typeof nameSchema>) => {
        const action = mode === 'edit' && subcategory 
            ? () => updateSubcategoryAction(category._id, subcategory.name, values.name)
            : () => addSubcategoryAction(category._id, values.name);
        
        const result = await action();
        if (result.success) {
            toast({ title: `Sub-category ${mode === 'edit' ? 'updated' : 'added'} successfully!` });
            form.reset({ name: '' });
            setIsOpen(false);
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    return (
         <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {mode === 'add' ? (
                     <Button variant="outline" size="sm">
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Sub-category
                    </Button>
                ) : (
                    <Button variant="ghost" size="icon" className="h-6 w-6"><Edit className="h-3 w-3" /></Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>{mode === 'edit' ? 'Edit Sub-category' : 'Add New Sub-category'}</DialogTitle></DialogHeader>
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Sub-category Name</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

function DeleteButton({ 
    type,
    item,
    onDeleted
}: {
    type: 'category' | 'subcategory',
    item: Category | { categoryId: string, sub: Subcategory },
    onDeleted: () => void,
}) {
    const { toast } = useToast();
    const isCategory = 'subcategories' in item;
    const name = isCategory ? item.name : (item as { sub: Subcategory }).sub.name;
    const productCount = isCategory ? item.productCount : (item as { sub: Subcategory }).sub.productCount;
    const disabled = productCount > 0;
    
    const handleDelete = async () => {
        const action = isCategory
            ? () => deleteCategoryAction(item._id)
            : () => deleteSubcategoryAction((item as { categoryId: string }).categoryId, name);

        const result = await action();
        if (result.success) {
            toast({ title: `${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully` });
            onDeleted();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className={`${type === 'subcategory' ? 'h-6 w-6' : ''} text-destructive hover:text-destructive`} disabled={disabled} title={disabled ? `Cannot delete, ${productCount} products are using this ${type}.` : `Delete ${type}`}>
                    <Trash2 className={type === 'subcategory' ? 'h-3 w-3' : 'h-4 w-4'} />
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will permanently delete the {type} "{name}". This action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}


export default function CategoryManager() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchCategories = async () => {
        setLoading(true);
        const fetchedCategories = await getCategories();
        setCategories(fetchedCategories);
        setLoading(false);
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const totalProducts = categories.reduce((total, cat) => total + (cat.productCount || 0), 0);

    if (loading) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Category Management</CardTitle>
                    <CardDescription>Organize your products by creating categories and sub-categories.</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Category Management</CardTitle>
                    <CardDescription>
                        Organize your products. 
                        Found {totalProducts} products across {categories.length} categories.
                    </CardDescription>
                </div>
                <CategoryForm mode="add" onFormSubmit={fetchCategories} />
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {categories.length > 0 ? categories.map((category) => (
                        <Card key={category._id} className="p-4">
                           <div className="flex justify-between items-center mb-4">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-lg flex items-center gap-2"><Tag className="h-5 w-5 text-primary"/>{category.name}</h3>
                                    <Badge variant="secondary">{category.productCount || 0} Products</Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                    <SubcategoryForm mode="add" category={category} onFormSubmit={fetchCategories} />
                                    <CategoryForm mode="edit" category={category} onFormSubmit={fetchCategories} />
                                    <DeleteButton type="category" item={category} onDeleted={fetchCategories} />
                                </div>
                           </div>
                           {category.subcategories.length > 0 ? (
                            <div className="flex flex-wrap gap-2 pl-4 border-l ml-2">
                                {category.subcategories.map(sub => (
                                    <Badge key={sub.name} variant="outline" className="font-normal flex items-center gap-1.5 group">
                                        <span>{sub.name}</span>
                                        <span className="ml-1 font-semibold text-muted-foreground bg-secondary h-5 w-5 flex items-center justify-center rounded-full text-xs">{sub.productCount}</span>
                                         <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <SubcategoryForm mode="edit" category={category} subcategory={sub} onFormSubmit={fetchCategories} />
                                            <DeleteButton type="subcategory" item={{ categoryId: category._id, sub }} onDeleted={fetchCategories} />
                                        </div>
                                    </Badge>
                                ))}
                            </div>
                           ) : (
                            <p className="text-sm text-muted-foreground ml-8">No sub-categories yet.</p>
                           )}
                        </Card>
                    )) : (
                         <div className="text-center text-muted-foreground py-8">
                            <Layers className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4">No categories have been created yet.</p>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
