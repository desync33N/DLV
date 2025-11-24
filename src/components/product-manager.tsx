

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, PlusCircle, Edit, Trash2, Package, Search, ExternalLink } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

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
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { getProducts, type Product } from '@/services/product-service';
import { addProductAction, updateProductAction, deleteProductAction } from '@/app/actions';
import { getCategories, type Category } from '@/services/category-service';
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

const productSchema = z.object({
  _id: z.string().optional(),
  name: z.string().min(3, 'Product name is required.'),
  description: z.string().min(10, 'Description is required.'),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
  category: z.string().min(1, 'Please select a category.'),
  subcategory: z.string().optional(),
  imageUrls: z.string().min(1, 'Please enter at least one image URL.'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative.'),
  sizes: z.string().min(1, 'Please enter at least one size.'),
  colors: z.string().min(1, 'Please enter at least one color.'),
  tags: z.string().optional(),
  discountPercentage: z.coerce.number().min(0).max(100).optional(),
  sizeChartUrl: z.string().url('Please enter a valid URL.').optional().or(z.literal('')),
});

type ProductFormValues = z.infer<typeof productSchema>;

function ProductForm({ product, onFormSubmit }: { product?: Product; onFormSubmit: () => void; }) {
    const [categories, setCategories] = useState<Category[]>([]);
    const form = useForm<ProductFormValues>({
        resolver: zodResolver(productSchema),
        defaultValues: product ? {
            ...product,
            imageUrls: (product.imageUrls || []).join('\n'),
            sizes: product.sizes.join(', '),
            colors: product.colors.join(', '),
            tags: (product.tags || []).join(', '),
            discountPercentage: product.discountPercentage || 0,
            sizeChartUrl: product.sizeChartUrl || '',
        } : {
            name: '',
            description: '',
            price: 0,
            category: '',
            subcategory: '',
            imageUrls: '',
            stock: 0,
            sizes: '',
            colors: '',
            tags: '',
            discountPercentage: 0,
            sizeChartUrl: '',
        },
    });

    const { toast } = useToast();
    const imageUrlsValue = form.watch('imageUrls');
    const imagePreviewUrls = imageUrlsValue.split('\n').filter(url => url.trim() !== '' && /^(http|https):\/\/[^ "]+$/.test(url));
    const selectedCategoryName = form.watch('category');
    
    const selectedCategory = useMemo(() => {
        return categories.find(c => c.name === selectedCategoryName);
    }, [categories, selectedCategoryName]);

    useEffect(() => {
        async function fetchCategories() {
            const fetchedCategories = await getCategories();
            setCategories(fetchedCategories);
            if (product && fetchedCategories.length > 0) {
                 form.setValue('category', product.category);
                 form.setValue('subcategory', product.subcategory);
            }
        }
        fetchCategories();
    }, [product, form]);
    
    useEffect(() => {
        // Reset subcategory if category changes and the old subcategory is not valid for the new category
        form.setValue('subcategory', '');
    }, [selectedCategoryName, form])


    const handleSubmit = async (values: ProductFormValues) => {
        const productData = {
            ...values,
            imageUrls: values.imageUrls.split('\n').filter(url => url.trim() !== ''),
            sizes: values.sizes.split(',').map(s => s.trim()).filter(s => s),
            colors: values.colors.split(',').map(c => c.trim()).filter(c => c),
            tags: values.tags?.split(',').map(t => t.trim()).filter(t => t) || [],
            discountPercentage: values.discountPercentage || 0,
        };

        const action = product?._id ? updateProductAction : addProductAction;
        // @ts-ignore
        const result = await action(productData);

        if (result.success) {
            toast({ title: `Product ${product?._id ? 'updated' : 'added'} successfully!` });
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Product Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="imageUrls" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Image URLs</FormLabel>
                        <FormControl>
                            <Textarea {...field} placeholder="Enter one image URL per line" rows={4} />
                        </FormControl>
                         <FormMessage />
                    </FormItem>
                )} />

                {imagePreviewUrls.length > 0 && (
                    <div>
                        <p className="text-sm font-medium mb-2">Image Previews</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                            {imagePreviewUrls.map((url, index) => (
                                <div key={index} className="relative aspect-square rounded-md overflow-hidden border">
                                    <Image src={url} alt={`Preview ${index + 1}`} fill className="object-cover" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                     <FormField control={form.control} name="price" render={({ field }) => (
                        <FormItem><FormLabel>Price</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="stock" render={({ field }) => (
                        <FormItem><FormLabel>Stock</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="category" render={({ field }) => (
                        <FormItem><FormLabel>Category</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {categories.map(cat => <SelectItem key={cat._id} value={cat.name}>{cat.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        <FormMessage /></FormItem>
                    )} />
                    {selectedCategory && selectedCategory.subcategories.length > 0 && (
                        <FormField control={form.control} name="subcategory" render={({ field }) => (
                            <FormItem><FormLabel>Sub-category</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Select a sub-category" /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {selectedCategory.subcategories.map(sub => <SelectItem key={sub.name} value={sub.name}>{sub.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            <FormMessage /></FormItem>
                        )} />
                    )}
                </div>
                 <FormField control={form.control} name="sizes" render={({ field }) => (
                    <FormItem><FormLabel>Sizes (comma-separated)</FormLabel><FormControl><Input placeholder="S, M, L, XL" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="colors" render={({ field }) => (
                    <FormItem><FormLabel>Colors (comma-separated)</FormLabel><FormControl><Input placeholder="Black, White, Blue" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="tags" render={({ field }) => (
                    <FormItem><FormLabel>Tags (comma-separated)</FormLabel><FormControl><Input placeholder="e.g. Summer Special, Flash Sale" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="discountPercentage" render={({ field }) => (
                    <FormItem><FormLabel>Discount Percentage (%)</FormLabel><FormControl><Input type="number" min="0" max="100" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="sizeChartUrl" render={({ field }) => (
                    <FormItem><FormLabel>Size Chart URL (Optional)</FormLabel><FormControl><Input placeholder="https://example.com/size-chart.jpg" {...field} /></FormControl><FormMessage /></FormItem>
                )} />

                <DialogFooter className="sticky bottom-0 bg-background pt-4">
                    <DialogClose asChild>
                      <Button type="button" variant="ghost">Cancel</Button>
                    </DialogClose>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Product
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}

export default function ProductManager() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();

    const fetchProducts = async () => {
        setLoading(true);
        const fetchedProducts = await getProducts();
        setProducts(fetchedProducts);
        setLoading(false);
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const filteredProducts = useMemo(() => {
        if (!searchTerm) {
            return products;
        }
        const lowercasedTerm = searchTerm.toLowerCase();
        return products.filter(product => 
            product.name.toLowerCase().includes(lowercasedTerm) ||
            (product.tags && product.tags.some(tag => tag.toLowerCase().includes(lowercasedTerm)))
        );
    }, [products, searchTerm]);

    const handleFormSubmit = () => {
        setIsFormOpen(false);
        setEditingProduct(undefined);
        fetchProducts();
    };

    const handleEdit = (product: Product) => {
        setEditingProduct(product);
        setIsFormOpen(true);
    };

    const handleDelete = async (productId: string) => {
        const result = await deleteProductAction(productId);
        if (result.success) {
            toast({ title: 'Product deleted successfully' });
            fetchProducts();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Product Management</CardTitle>
                    <CardDescription>Add, edit, or remove products from your store.</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-8">
                     <Loader2 className="h-8 w-8 animate-spin" />
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Product Management</CardTitle>
                    <CardDescription>
                        Found {filteredProducts.length} of {products.length} products.
                    </CardDescription>
                </div>
                <Dialog open={isFormOpen} onOpenChange={(open) => {
                    if(!open) setEditingProduct(undefined);
                    setIsFormOpen(open);
                 }}>
                    <DialogTrigger asChild>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add New Product
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
                            <DialogDescription>Fill in the details for the product below.</DialogDescription>
                        </DialogHeader>
                        <ProductForm 
                            product={editingProduct} 
                            onFormSubmit={handleFormSubmit}
                        />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                <div className="relative w-full mb-6">
                    <Input
                        type="search"
                        placeholder="Search by name or tag (e.g., Flash Sale)..."
                        className="pl-10 h-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                </div>
                <div className="space-y-4">
                    {filteredProducts.length > 0 ? filteredProducts.map((product) => (
                        <Card key={product._id} className="flex flex-col sm:flex-row items-start p-4 gap-4">
                            <Image src={(product.imageUrls && product.imageUrls[0]) || 'https://placehold.co/80x100'} alt={product.name} width={80} height={100} className="rounded-md object-cover w-20 h-24" />
                            <div className="flex-grow">
                                <Link href={`/products/${product._id}`} className="font-semibold hover:underline">{product.name} <ExternalLink className="inline h-3 w-3" /></Link>
                                <div className="text-sm text-muted-foreground">
                                    <span>${product.price.toFixed(2)} &bull; Stock: {product.stock} &bull; {product.category}{product.subcategory && ` > ${product.subcategory}`}</span>
                                    {product.discountPercentage && product.discountPercentage > 0 && (
                                        <span className="ml-2 text-red-500 font-bold">({product.discountPercentage}% off)</span>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">Sizes: {product.sizes.join(', ')}</p>
                                <p className="text-xs text-muted-foreground">Colors: {product.colors.join(', ')}</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0 self-start">
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(product)}><Edit className="h-4 w-4" /></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete the product "{product.name}". This action cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(product._id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </Card>
                    )) : (
                         <div className="text-center text-muted-foreground py-8">
                            <Package className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4">No products found matching your search.</p>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

    






