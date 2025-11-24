
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, PlusCircle, Edit, Trash2, Newspaper, CheckCircle, XCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { getAllBlogPosts, type BlogPost } from '@/services/blog-service';
import { createBlogPostAction, updateBlogPostAction, deleteBlogPostAction } from '@/app/actions';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { format } from 'date-fns';

const blogPostSchema = z.object({
  _id: z.string().optional(),
  title: z.string().min(5, 'Title is required.'),
  excerpt: z.string().min(10, 'Excerpt is required.'),
  content: z.string().min(50, 'Content is required.'),
  imageUrl: z.string().url('Please enter a valid image URL.'),
  hint: z.string().optional(),
  isPublished: z.boolean(),
});

type BlogPostFormValues = z.infer<typeof blogPostSchema>;

function BlogPostForm({ post, onFormSubmit }: { post?: BlogPost, onFormSubmit: () => void }) {
    const form = useForm<BlogPostFormValues>({
        resolver: zodResolver(blogPostSchema),
        defaultValues: post || {
            title: '',
            excerpt: '',
            content: '',
            imageUrl: '',
            hint: '',
            isPublished: false,
        },
    });

    const { toast } = useToast();
    const imageUrlValue = form.watch('imageUrl');

    const handleSubmit = async (values: BlogPostFormValues) => {
        const action = values._id ? updateBlogPostAction.bind(null, values._id) : createBlogPostAction;
        const result = await action(values);

        if (result.success) {
            toast({ title: `Blog post ${values._id ? 'updated' : 'created'} successfully!` });
            onFormSubmit();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="excerpt" render={({ field }) => (
                    <FormItem><FormLabel>Excerpt</FormLabel><FormControl><Textarea {...field} rows={3} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="content" render={({ field }) => (
                    <FormItem><FormLabel>Content (Markdown supported)</FormLabel><FormControl><Textarea {...field} rows={10} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="imageUrl" render={({ field }) => (
                    <FormItem><FormLabel>Image URL</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                {imageUrlValue && (
                    <div className="relative aspect-video w-full overflow-hidden rounded-md border">
                        <Image src={imageUrlValue} alt="Image Preview" fill className="object-cover" />
                    </div>
                )}
                <FormField control={form.control} name="hint" render={({ field }) => (
                    <FormItem><FormLabel>Image AI Hint (Optional)</FormLabel><FormControl><Input placeholder="e.g. fashion model" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="isPublished" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                            <FormLabel>Publish Post</FormLabel>
                        </div>
                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                )} />
                <DialogFooter className="sticky bottom-0 bg-background pt-4">
                    <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Post
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}

export default function BlogManager() {
    const [posts, setPosts] = useState<BlogPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<BlogPost | undefined>(undefined);
    const { toast } = useToast();

    const fetchPosts = async () => {
        setLoading(true);
        const fetchedPosts = await getAllBlogPosts();
        setPosts(fetchedPosts);
        setLoading(false);
    };

    useEffect(() => {
        fetchPosts();
    }, []);

    const handleFormSubmit = () => {
        setIsFormOpen(false);
        setEditingPost(undefined);
        fetchPosts();
    };

    const handleEdit = (post: BlogPost) => {
        setEditingPost(post);
        setIsFormOpen(true);
    };

    const handleDelete = async (postId: string) => {
        const result = await deleteBlogPostAction(postId);
        if (result.success) {
            toast({ title: 'Post deleted successfully' });
            fetchPosts();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };
    
    if (loading) {
        return (
            <Card>
                <CardHeader><CardTitle>Blog Management</CardTitle></CardHeader>
                <CardContent className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Blog Management</CardTitle>
                <CardDescription>Create, edit, and manage your store's blog posts.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {posts.length > 0 ? posts.map((post) => (
                        <Card key={post._id} className="flex flex-col sm:flex-row items-start p-4 gap-4">
                            <Image src={post.imageUrl} alt={post.title} width={128} height={72} className="rounded-md object-cover w-32 h-auto aspect-video border" />
                            <div className="flex-grow">
                                <div className="flex items-center gap-2">
                                     <Link href={`/blog/${post.slug}`} className="font-semibold hover:underline" target="_blank">{post.title}</Link>
                                     {post.isPublished ? (
                                        <span className="flex items-center text-xs text-green-600"><CheckCircle className="h-3 w-3 mr-1"/> Published</span>
                                     ) : (
                                        <span className="flex items-center text-xs text-red-600"><XCircle className="h-3 w-3 mr-1"/> Draft</span>
                                     )}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    <p>By {post.authorName} on {format(new Date(post.createdAt), 'PPP')}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0 self-start">
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(post)}><Edit className="h-4 w-4" /></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete the post "{post.title}". This action cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDelete(post._id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </Card>
                    )) : (
                         <div className="text-center text-muted-foreground py-8">
                            <Newspaper className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4">No blog posts have been created yet.</p>
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter>
                 <Dialog open={isFormOpen} onOpenChange={(open) => {
                    if(!open) setEditingPost(undefined);
                    setIsFormOpen(open);
                 }}>
                    <DialogTrigger asChild>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" /> Create New Post
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editingPost ? 'Edit Post' : 'Create New Post'}</DialogTitle>
                        </DialogHeader>
                        <BlogPostForm post={editingPost} onFormSubmit={handleFormSubmit} />
                    </DialogContent>
                </Dialog>
            </CardFooter>
        </Card>
    );
}
